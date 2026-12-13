import {
  calculateEstimate,
  calculatePanelRow,
  calculateEdgeRow,
  calculateSimpleRow,
  toNumber
} from './calculator.js';

const nn = (value) => Math.max(0, toNumber(value));

const STORAGE_KEY = 'craftquote.current.v2';
const OLD_STORAGE_KEY = 'craftquote.current.v1';
const $ = selector => document.querySelector(selector);

const makeId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `row-${Date.now()}-${Math.random().toString(16).slice(2)}`;

const emptyProject = () => ({
  version: 2,
  id: makeId(),
  name: '',
  client: '',
  currency: 'RUB',
  markupPercent: 0,
  taxPercent: 0,
  notes: '',
  panels: [],
  edges: [],
  fittings: [],
  labor: [],
  extras: []
});

let project = emptyProject();
let saveTimer;

const templates = {
  panels: () => ({
    id: makeId(),
    name: '',
    quantity: 1,
    sheetWidthMm: 2800,
    sheetHeightMm: 2070,
    priceMode: 'sheet',
    price: 0
  }),
  edges: () => ({
    id: makeId(),
    name: '',
    meters: 0,
    pricePerMeter: 0
  }),
  fittings: () => ({
    id: makeId(),
    name: '',
    quantity: 1,
    unitPrice: 0
  }),
  labor: () => ({
    id: makeId(),
    name: '',
    mode: 'hourly',
    amount: 0,
    hours: 1,
    hourlyRate: 0,
    percent: 0,
    base: 'cost'
  }),
  extras: () => ({
    id: makeId(),
    name: '',
    quantity: 1,
    unitPrice: 0
  })
};

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);
}

function formatMoney(value) {
  const currency = ['RUB', 'EUR', 'USD', 'GBP'].includes(project.currency)
    ? project.currency
    : 'RUB';

  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2
  }).format(Number.isFinite(value) ? value : 0);
}

function numberInput(section, index, field, value, label, step = '1') {
  return `<input class="cell-input" type="number" min="0"
    step="${step}" value="${escapeHtml(value)}"
    data-section="${section}" data-index="${index}"
    data-field="${field}" aria-label="${label}">`;
}

function textInput(section, index, field, value, label) {
  return `<input class="cell-input cell-name" type="text"
    maxlength="100" value="${escapeHtml(value)}"
    data-section="${section}" data-index="${index}"
    data-field="${field}" aria-label="${label}"
    placeholder="Наименование">`;
}

function selectInput(section, index, field, value, options, label) {
  return `<select class="cell-input" data-section="${section}"
    data-index="${index}" data-field="${field}"
    aria-label="${label}">
    ${options.map(option =>
      `<option value="${option.value}" ${value === option.value ? 'selected' : ''}>
        ${option.label}
      </option>`
    ).join('')}
  </select>`;
}

function deleteButton(section, index) {
  return `<button class="delete-row" type="button"
    data-delete="${section}" data-index="${index}"
    aria-label="Удалить строку">×</button>`;
}

function renderPanels() {
  const rows = project.panels.map((row, index) => {
    const result = calculatePanelRow(row);

    return `<tr>
      <td>${textInput('panels', index, 'name', row.name, 'Название материала')}</td>
      <td>${numberInput('panels', index, 'quantity', row.quantity, 'Количество листов')}</td>
      <td><div class="inline-pair">
        ${numberInput('panels', index, 'sheetWidthMm', row.sheetWidthMm, 'Ширина листа')}
        <span>×</span>
        ${numberInput('panels', index, 'sheetHeightMm', row.sheetHeightMm, 'Высота листа')}
      </div></td>
      <td>${selectInput('panels', index, 'priceMode', row.priceMode, [
        { value: 'sheet', label: 'За лист' },
        { value: 'm2', label: 'За м²' }
      ], 'Способ расчёта цены')}</td>
      <td>${numberInput('panels', index, 'price', row.price, 'Цена', '0.01')}</td>
      <td class="cell-total">${formatMoney(result.panelCost)}</td>
      <td>${deleteButton('panels', index)}</td>
    </tr>`;
  });

  $('#panels-rows').innerHTML = rows.join('') ||
    '<tr class="empty-row"><td colspan="7">Материалы ещё не добавлены.</td></tr>';
}

function renderEdges() {
  const rows = project.edges.map((row, index) => {
    const result = calculateEdgeRow(row);

    return `<tr>
      <td>${textInput('edges', index, 'name', row.name, 'Тип кромки')}</td>
      <td>${numberInput('edges', index, 'meters', row.meters, 'Метраж', '0.1')}</td>
      <td>${numberInput('edges', index, 'pricePerMeter', row.pricePerMeter, 'Цена за метр', '0.01')}</td>
      <td class="cell-total">${formatMoney(result.total)}</td>
      <td>${deleteButton('edges', index)}</td>
    </tr>`;
  });

  $('#edge-rows').innerHTML = rows.join('') ||
    '<tr class="empty-row"><td colspan="5">Кромка ещё не добавлена.</td></tr>';
}

function renderSimpleRows(section, targetId) {
  const rows = project[section].map((row, index) => {
    const total = calculateSimpleRow(row);

    return `<tr>
      <td>${textInput(section, index, 'name', row.name, 'Наименование')}</td>
      <td>${numberInput(section, index, 'quantity', row.quantity, 'Количество', '0.1')}</td>
      <td>${numberInput(section, index, 'unitPrice', row.unitPrice, 'Цена за единицу', '0.01')}</td>
      <td class="cell-total">${formatMoney(total)}</td>
      <td>${deleteButton(section, index)}</td>
    </tr>`;
  });

  $(`#${targetId}`).innerHTML = rows.join('') ||
    '<tr class="empty-row"><td colspan="5">Позиции ещё не добавлены.</td></tr>';
}

function renderLabor() {
  const rows = project.labor.map((row, index) => {
    let settings = '';

    if (row.mode === 'fixed') {
      settings = numberInput('labor', index, 'amount', row.amount, 'Фиксированная оплата', '0.01');
    } else if (row.mode === 'percent') {
      settings = `<div class="labor-settings">
        ${numberInput('labor', index, 'percent', row.percent, 'Процент', '0.1')}
        ${selectInput('labor', index, 'base', row.base, [
          { value: 'cost', label: 'От себестоимости' },
          { value: 'markup', label: 'С наценкой' },
          { value: 'final', label: 'От цены клиенту' }
        ], 'База процента')}
      </div>`;
    } else {
      settings = `<div class="labor-settings">
        ${numberInput('labor', index, 'hours', row.hours, 'Часы', '0.1')}
        ${numberInput('labor', index, 'hourlyRate', row.hourlyRate, 'Ставка за час', '0.01')}
      </div>`;
    }

    return `<tr>
      <td>${textInput('labor', index, 'name', row.name, 'Работа или сборщик')}</td>
      <td>${selectInput('labor', index, 'mode', row.mode, [
        { value: 'fixed', label: 'Фиксированная' },
        { value: 'hourly', label: 'Почасовая' },
        { value: 'percent', label: 'Процент' }
      ], 'Способ оплаты')}</td>
      <td>${settings}</td>
      <td class="cell-total" data-labor-total="${index}">—</td>
      <td>${deleteButton('labor', index)}</td>
    </tr>`;
  });

  $('#labor-rows').innerHTML = rows.join('') ||
    '<tr class="empty-row"><td colspan="5">Работы ещё не добавлены.</td></tr>';
}

function renderSummary() {
  const result = calculateEstimate(project);

  const values = {
    'sum-panels': result.panelMaterials,
    'sum-edge': result.edgeBanding,
    'sum-hardware': result.hardware,
    'sum-labor': result.laborCost,
    'sum-extras': result.otherCosts,
    'sum-direct': result.directCost,
    'sum-markup': result.markupAmount,
    'sum-tax': result.taxAmount,
    'sum-total': result.total
  };

  for (const [id, value] of Object.entries(values)) {
    $(`#${id}`).textContent = formatMoney(value);
  }

  result.laborDetails.forEach((value, index) => {
    const cell = $(`[data-labor-total="${index}"]`);
    if (cell) cell.textContent = formatMoney(value);
  });

  const warning = $('#labor-warning');
  if (warning) {
    warning.hidden = !result.laborWarning;
    warning.textContent = result.laborWarning
      ? 'Слишком большой процент оплаты сборщиков. Проверьте ставки: расчёт зарплаты не может быть выполнен.'
      : '';
  }
}

function renderMeta() {
  $('#project-name').value = project.name;
  $('#client-name').value = project.client;
  $('#currency').value = project.currency;
  $('#markup-percent').value = project.markupPercent;
  $('#tax-percent').value = project.taxPercent;
  $('#project-notes').value = project.notes;
}

function render() {
  renderMeta();
  renderPanels();
  renderEdges();
  renderSimpleRows('fittings', 'fittings-rows');
  renderLabor();
  renderSimpleRows('extras', 'extras-rows');
  renderSummary();
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
    $('#save-status').textContent = '● Сохранено на этом устройстве';
  } catch (error) {
    $('#save-status').textContent = '● Не удалось сохранить';
    console.error(error);
  }
}

function scheduleSave() {
  $('#save-status').textContent = '● Сохранение…';
  clearTimeout(saveTimer);
  saveTimer = setTimeout(persist, 250);
}

function addRow(section) {
  if (!templates[section]) return;
  project[section].push(templates[section]());
  render();
  scheduleSave();
}

function updateField(section, index, field, value) {
  if (section === 'meta') {
    const allowed = ['name', 'client', 'currency', 'notes'];
    if (allowed.includes(field)) project[field] = value;
    if (field === 'markupPercent') project[field] = Math.min(10000, nn(value));
    if (field === 'taxPercent') project[field] = Math.min(100, nn(value));
    return;
  }

  const rows = project[section];
  if (!rows || !rows[index]) return;

  const allowed = Object.keys(templates[section]());
  if (!allowed.includes(field) || field === 'id') return;

  const numericFields = [
    'quantity', 'sheetWidthMm', 'sheetHeightMm', 'price',
    'meters', 'pricePerMeter', 'unitPrice',
    'amount', 'hours', 'hourlyRate', 'percent'
  ];

  rows[index][field] = numericFields.includes(field)
    ? nn(value)
    : value;
}

function updateComputedRow(section, index) {
  const row = project[section][index];
  if (!row) return;

  if (section === 'panels') {
    const result = calculatePanelRow(row);
    const cells = $('#panels-rows').rows[index]?.cells;
    if (cells) cells[5].textContent = formatMoney(result.panelCost);
  }

  if (section === 'edges') {
    const result = calculateEdgeRow(row);
    const cells = $('#edge-rows').rows[index]?.cells;
    if (cells) cells[3].textContent = formatMoney(result.total);
  }

  if (['fittings', 'extras'].includes(section)) {
    const target = section === 'fittings' ? 'fittings-rows' : 'extras-rows';
    const cells = $(`#${target}`).rows[index]?.cells;
    if (cells) cells[3].textContent = formatMoney(calculateSimpleRow(row));
  }
}

function handleInput(event) {
  const target = event.target;

  if (target.matches('[data-section][data-field]')) {
    const section = target.dataset.section;
    const index = Number(target.dataset.index);
    const field = target.dataset.field;

    updateField(section, index, field, target.value);

    if (
      (section === 'panels' && field === 'priceMode') ||
      (section === 'labor' && ['mode', 'base'].includes(field))
    ) {
      render();
    } else {
      updateComputedRow(section, index);
      renderSummary();
    }

    scheduleSave();
    return;
  }

  const metaMap = {
    'project-name': 'name',
    'client-name': 'client',
    'currency': 'currency',
    'markup-percent': 'markupPercent',
    'tax-percent': 'taxPercent',
    'project-notes': 'notes'
  };

  if (metaMap[target.id]) {
    const field = metaMap[target.id];
    updateField('meta', 0, field, target.value);
    renderSummary();
    scheduleSave();
  }
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeFilename(value) {
  return String(value || 'craftquote-estimate')
    .toLowerCase()
    .replace(/[^a-z0-9а-яё_-]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'craftquote-estimate';
}

function exportJson() {
  downloadBlob(
    new Blob([JSON.stringify(project, null, 2)], {
      type: 'application/json;charset=utf-8'
    }),
    `${safeFilename(project.name)}.json`
  );
}

function csvCell(value) {
  return `"${String(value ?? '').replace(/"/g, '""')}"`;
}

function exportCsv() {
  const rows = [[
    'Раздел', 'Наименование', 'Количество',
    'Цена', 'Примечание', 'Сумма'
  ]];

  project.panels.forEach(row => {
    const result = calculatePanelRow(row);
    rows.push([
      'Плитный материал',
      row.name,
      row.quantity,
      row.price,
      row.priceMode === 'm2'
        ? `Цена за м²; лист ${row.sheetWidthMm}×${row.sheetHeightMm} мм; площадь ${result.sheetAreaM2.toFixed(3)} м²`
        : 'Цена за лист',
      result.panelCost
    ]);
  });

  project.edges.forEach(row => {
    rows.push([
      'Кромка', row.name, row.meters,
      row.pricePerMeter, 'Погонные метры',
      calculateEdgeRow(row).total
    ]);
  });

  project.fittings.forEach(row => {
    rows.push([
      'Фурнитура', row.name, row.quantity,
      row.unitPrice, '', calculateSimpleRow(row)
    ]);
  });

  const estimate = calculateEstimate(project);

  project.labor.forEach((row, index) => {
    rows.push([
      'Работы', row.name,
      row.mode === 'percent' ? row.percent : row.hours,
      row.mode,
      row.base || '',
      estimate.laborDetails[index]
    ]);
  });

  project.extras.forEach(row => {
    rows.push([
      'Прочие расходы', row.name, row.quantity,
      row.unitPrice, '', calculateSimpleRow(row)
    ]);
  });

  rows.push(['ИТОГО', '', '', '', 'Себестоимость', estimate.directCost]);
  rows.push(['ИТОГО', '', '', '', 'Наценка', estimate.markupAmount]);
  rows.push(['ИТОГО', '', '', '', 'Налог', estimate.taxAmount]);
  rows.push(['ИТОГО', '', '', '', 'Цена для клиента', estimate.total]);

  downloadBlob(
    new Blob(['\ufeff' + rows.map(row => row.map(csvCell).join(';')).join('\r\n')], {
      type: 'text/csv;charset=utf-8'
    }),
    `${safeFilename(project.name)}.csv`
  );
}

function normalizeProject(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('Некорректный файл сметы.');
  }

  const result = emptyProject();

  result.name = String(data.name ?? '').slice(0, 100);
  result.client = String(data.client ?? '').slice(0, 100);
  result.currency = ['RUB', 'EUR', 'USD', 'GBP'].includes(data.currency)
    ? data.currency : 'RUB';
  result.markupPercent = nn(data.markupPercent);
  result.taxPercent = Math.min(100, nn(data.taxPercent));
  result.notes = String(data.notes ?? '').slice(0, 1000);

  if (data.version === 1) {
    result.panels = (data.panels || []).map(row => {
      const width = nn(row.sheetWidthMm);
      const height = nn(row.sheetHeightMm);
      const partArea = nn(row.widthMm) * nn(row.heightMm) *
        nn(row.quantity) / 1_000_000;
      const sheetArea = width * height / 1_000_000;
      const oldSheets = sheetArea > 0 && partArea > 0
        ? Math.ceil(partArea * (1 + nn(row.wastePercent) / 100) / sheetArea)
        : nn(row.quantity);

      return {
        id: makeId(),
        name: String(row.name ?? '').slice(0, 100),
        quantity: oldSheets,
        sheetWidthMm: width || 2800,
        sheetHeightMm: height || 2070,
        priceMode: 'sheet',
        price: nn(row.sheetPrice)
      };
    });

    result.edges = (data.panels || [])
      .filter(row => nn(row.edgeMetersPerUnit) > 0 || nn(row.edgePricePerMeter) > 0)
      .map(row => ({
        id: makeId(),
        name: String(row.name ?? 'Кромка').slice(0, 100),
        meters: nn(row.edgeMetersPerUnit) * nn(row.quantity),
        pricePerMeter: nn(row.edgePricePerMeter)
      }));

    result.fittings = (data.fittings || []).map(row => ({
      id: makeId(),
      name: String(row.name ?? '').slice(0, 100),
      quantity: nn(row.quantity),
      unitPrice: nn(row.unitPrice)
    }));

    result.labor = (data.labor || []).map(row => ({
      id: makeId(),
      name: String(row.name ?? '').slice(0, 100),
      mode: 'hourly',
      amount: 0,
      hours: nn(row.hours),
      hourlyRate: nn(row.hourlyRate),
      percent: 0,
      base: 'cost'
    }));

    result.extras = (data.extras || []).map(row => ({
      id: makeId(),
      name: String(row.name ?? '').slice(0, 100),
      quantity: nn(row.quantity),
      unitPrice: nn(row.unitPrice)
    }));

    return result;
  }

  if (data.version !== 2) {
    throw new Error('Версия файла не поддерживается.');
  }

  for (const section of ['panels', 'edges', 'fittings', 'labor', 'extras']) {
    if (!Array.isArray(data[section]) || data[section].length > 500) {
      throw new Error(`Некорректный раздел: ${section}`);
    }

    result[section] = data[section].map(row => {
      const template = templates[section]();
      const clean = { id: makeId() };

      for (const field of Object.keys(template)) {
        if (field === 'id') continue;
        clean[field] = typeof template[field] === 'number'
          ? nn(row[field] ?? template[field])
          : (row[field] ?? template[field]);
      }

      if (section === 'panels' && !['sheet', 'm2'].includes(clean.priceMode)) {
        clean.priceMode = 'sheet';
      }

      if (section === 'labor') {
        if (!['fixed', 'hourly', 'percent'].includes(clean.mode)) clean.mode = 'hourly';
        if (!['cost', 'markup', 'final'].includes(clean.base)) clean.base = 'cost';
      }

      return clean;
    });
  }

  return result;
}

function importJson(file) {
  if (!file) return;

  if (file.size > 1_000_000) {
    alert('Файл слишком большой. Максимальный размер — 1 МБ.');
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    try {
      project = normalizeProject(JSON.parse(String(reader.result)));
      render();
      persist();
    } catch (error) {
      alert(`Не удалось импортировать смету: ${error.message}`);
    }
  };

  reader.onerror = () => alert('Не удалось прочитать файл.');
  reader.readAsText(file);
}

function loadDraft() {
  try {
    let saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      saved = localStorage.getItem(OLD_STORAGE_KEY);
    }

    if (saved) {
      project = normalizeProject(JSON.parse(saved));
      persist();
    }
  } catch (error) {
    console.warn('Не удалось загрузить черновик:', error);
    project = emptyProject();
  }
}

function startNewProject() {
  const hasContent =
    project.name || project.client || project.notes ||
    ['panels', 'edges', 'fittings', 'labor', 'extras']
      .some(key => project[key].length);

  if (hasContent && !confirm(
    'Создать новую смету? Сначала скачайте JSON, если хотите сохранить текущую.'
  )) return;

  project = emptyProject();
  render();
  persist();
}

document.addEventListener('click', event => {
  const add = event.target.closest('[data-add]');
  if (add) addRow(add.dataset.add);

  const remove = event.target.closest('[data-delete]');
  if (remove) {
    const section = remove.dataset.delete;
    const index = Number(remove.dataset.index);

    if (project[section]) {
      project[section].splice(index, 1);
      render();
      scheduleSave();
    }
  }
});

document.addEventListener('input', handleInput);

document.addEventListener('change', event => {
  if (event.target.matches('select[data-section][data-field]')) {
    handleInput(event);
  }
});

$('#new-project').addEventListener('click', startNewProject);
$('#print-quote').addEventListener('click', () => window.print());
$('#export-csv').addEventListener('click', exportCsv);
$('#save-json').addEventListener('click', exportJson);

$('#load-json').addEventListener('click', () => $('#json-file').click());

$('#json-file').addEventListener('change', event => {
  importJson(event.target.files?.[0]);
  event.target.value = '';
});

loadDraft();
render();
