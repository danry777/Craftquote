
import {
  calculateEstimate,
  calculatePanelRow,
  calculateLaborRow,
  calculateSimpleRow,
  toNumber
} from './calculator.js';

const STORAGE_KEY = 'craftquote.current.v1';
const $ = (selector) => document.querySelector(selector);
const makeId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `row-${Date.now()}-${Math.random().toString(16).slice(2)}`;

const emptyProject = () => ({
  version: 1,
  id: makeId(),
  name: '',
  client: '',
  currency: 'RUB',
  markupPercent: 0,
  taxPercent: 0,
  notes: '',
  panels: [],
  fittings: [],
  labor: [],
  extras: [],
});

let project = emptyProject();
let saveTimer;

const templates = {
  panels: () => ({
    id: makeId(),
    name: '',
    widthMm: 600,
    heightMm: 720,
    quantity: 1,
    sheetWidthMm: 2800,
    sheetHeightMm: 2070,
    sheetPrice: 0,
    wastePercent: 10,
    edgeMetersPerUnit: 0,
    edgePricePerMeter: 0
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
    hours: 1,
    hourlyRate: 0
  }),
  extras: () => ({
    id: makeId(),
    name: '',
    quantity: 1,
    unitPrice: 0
  }),
};

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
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

  try {
    return new Intl.NumberFormat('ru-RU', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2
    }).format(Number.isFinite(value) ? value : 0);
  } catch {
    return `${(value || 0).toFixed(2)} ${currency}`;
  }
}

function numberInput(section, index, field, value, label, options = {}) {
  const min = options.min ?? '0';
  const step = options.step ?? '1';
  const cls = options.className ?? 'cell-input';

  return `<input class="${cls}" type="number" min="${min}" step="${step}"
    value="${escapeHtml(value)}"
    data-section="${section}" data-index="${index}"
    data-field="${field}" aria-label="${escapeHtml(label)}">`;
}

function textInput(section, index, field, value, label) {
  return `<input class="cell-input cell-name" type="text" maxlength="100"
    value="${escapeHtml(value)}"
    data-section="${section}" data-index="${index}"
    data-field="${field}" aria-label="${escapeHtml(label)}"
    placeholder="Наименование">`;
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
      <td>${numberInput('panels', index, 'widthMm', row.widthMm, 'Ширина детали')}</td>
      <td>${numberInput('panels', index, 'heightMm', row.heightMm, 'Высота детали')}</td>
      <td>${numberInput('panels', index, 'quantity', row.quantity, 'Количество')}</td>
      <td><div class="inline-pair">
        ${numberInput('panels', index, 'sheetWidthMm', row.sheetWidthMm, 'Ширина листа')}
        <span>×</span>
        ${numberInput('panels', index, 'sheetHeightMm', row.sheetHeightMm, 'Высота листа')}
      </div></td>
      <td>${numberInput('panels', index, 'sheetPrice', row.sheetPrice, 'Цена листа', { step: '0.01' })}</td>
      <td>${numberInput('panels', index, 'wastePercent', row.wastePercent, 'Запас процентов', { step: '0.1' })}</td>
      <td class="cell-muted">${result.estimatedSheets || '—'}</td>
      <td class="cell-total">${formatMoney(result.panelCost)}</td>
      <td>${deleteButton('panels', index)}</td>
    </tr>`;
  });

  $('#panels-rows').innerHTML = rows.join('') ||
    '<tr class="empty-row"><td colspan="10">Материалы ещё не добавлены. Нажмите «Добавить материал».</td></tr>';
}

function renderEdges() {
  const rows = project.panels.map((row, index) => {
    const result = calculatePanelRow(row);

    return `<tr>
      <td>${escapeHtml(row.name || `Материал ${index + 1}`)}</td>
      <td>${numberInput('panels', index, 'edgeMetersPerUnit', row.edgeMetersPerUnit, 'Метры кромки на единицу', { step: '0.1' })}</td>
      <td>${numberInput('panels', index, 'edgePricePerMeter', row.edgePricePerMeter, 'Цена кромки за метр', { step: '0.01' })}</td>
      <td class="cell-total">${result.edgeMeters.toFixed(2)} м · ${formatMoney(result.edgeCost)}</td>
      <td></td>
    </tr>`;
  });

  $('#edge-rows').innerHTML = rows.join('') ||
    '<tr class="empty-row"><td colspan="5">Добавьте плитный материал, чтобы рассчитать кромку.</td></tr>';
}

function renderSimpleRows(section, targetId) {
  const rows = project[section].map((row, index) => {
    const isLabor = section === 'labor';
    const total = isLabor
      ? calculateLaborRow(row)
      : calculateSimpleRow(row);

    const qtyField = isLabor ? 'hours' : 'quantity';
    const rateField = isLabor ? 'hourlyRate' : 'unitPrice';
    const qtyLabel = isLabor ? 'Часы' : 'Количество';
    const rateLabel = isLabor ? 'Ставка за час' : 'Цена за единицу';

    return `<tr>
      <td>${textInput(section, index, 'name', row.name, 'Наименование')}</td>
      <td>${numberInput(section, index, qtyField, row[qtyField], qtyLabel, { step: '0.1' })}</td>
      <td>${numberInput(section, index, rateField, row[rateField], rateLabel, { step: '0.01' })}</td>
      <td class="cell-total">${formatMoney(total)}</td>
      <td>${deleteButton(section, index)}</td>
    </tr>`;
  });

  $(`#${targetId}`).innerHTML = rows.join('') ||
    '<tr class="empty-row"><td colspan="5">Позиции ещё не добавлены.</td></tr>';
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
    'sum-total': result.total,
  };

  for (const [id, value] of Object.entries(values)) {
    $(`#${id}`).textContent = formatMoney(value);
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
  renderSimpleRows('labor', 'labor-rows');
  renderSimpleRows('extras', 'extras-rows');
  renderSummary();
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
    $('#save-status').textContent = '● Сохранено на этом устройстве';
  } catch (error) {
    $('#save-status').textContent = '● Не удалось сохранить локально';
    console.error('CraftQuote storage error:', error);
  }
}

function scheduleSave() {
  $('#save-status').textContent = '● Сохранение…';
  clearTimeout(saveTimer);
  saveTimer = setTimeout(persist, 250);
}

function addRow(section) {
  if (!Object.hasOwn(templates, section)) return;

  project[section].push(templates[section]());
  render();
  scheduleSave();
}

function updateField(section, index, field, value) {
  if (section === 'meta') {
    if (['name', 'client', 'currency', 'notes'].includes(field)) {
      project[field] = value;
    }

    if (field === 'markupPercent') {
      project[field] = Math.min(10000, Math.max(0, toNumber(value)));
    }

    if (field === 'taxPercent') {
      project[field] = Math.min(100, Math.max(0, toNumber(value)));
    }

    return;
  }

  if (!Object.hasOwn(templates, section) || !project[section][index]) return;

  const allowedFields = Object.keys(templates[section]());
  if (!allowedFields.includes(field) || field === 'id') return;

  const numericFields = [
    'widthMm', 'heightMm', 'quantity',
    'sheetWidthMm', 'sheetHeightMm',
    'sheetPrice', 'wastePercent',
    'edgeMetersPerUnit', 'edgePricePerMeter',
    'unitPrice', 'hours', 'hourlyRate'
  ];

  project[section][index][field] = numericFields.includes(field)
    ? toNumber(value)
    : value;
}

function updateComputedRow(section, index) {
  const rowIndex = Number(index);

  if (section === 'panels') {
    const panelRow = project.panels[rowIndex];
    if (!panelRow) return;

    const calculated = calculatePanelRow(panelRow);
    const panelCells = $('#panels-rows').rows[rowIndex]?.cells;

    if (panelCells) {
      panelCells[7].textContent = calculated.estimatedSheets || '—';
      panelCells[8].textContent = formatMoney(calculated.panelCost);
    }

    const edgeCells = $('#edge-rows').rows[rowIndex]?.cells;

    if (edgeCells) {
      edgeCells[0].textContent = panelRow.name || `Материал ${rowIndex + 1}`;
      edgeCells[3].textContent =
        `${calculated.edgeMeters.toFixed(2)} м · ${formatMoney(calculated.edgeCost)}`;
    }

    return;
  }

  const targetId = {
    fittings: 'fittings-rows',
    labor: 'labor-rows',
    extras: 'extras-rows'
  }[section];

  const currentRow = targetId
    ? $(`#${targetId}`).rows[rowIndex]
    : null;

  if (!currentRow || !project[section][rowIndex]) return;

  const value = section === 'labor'
    ? calculateLaborRow(project[section][rowIndex])
    : calculateSimpleRow(project[section][rowIndex]);

  currentRow.cells[3].textContent = formatMoney(value);
}

function handleInput(event) {
  const target = event.target;

  if (target.matches('[data-section][data-field]')) {
    updateField(
      target.dataset.section,
      Number(target.dataset.index),
      target.dataset.field,
      target.value
    );

    updateComputedRow(target.dataset.section, target.dataset.index);
    renderSummary();
    scheduleSave();
    return;
  }

  const metaMap = {
    'project-name': ['name', 'text'],
    'client-name': ['client', 'text'],
    'currency': ['currency', 'text'],
    'markup-percent': ['markupPercent', 'number'],
    'tax-percent': ['taxPercent', 'number'],
    'project-notes': ['notes', 'text'],
  };

  const config = metaMap[target.id];

  if (config) {
    updateField('meta', 0, config[0], target.value);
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

  URL.revokeObjectURL(url);
}

function safeFilename(value) {
  return String(value || 'craftquote-estimate')
    .toLowerCase()
    .replace(/[^a-z0-9а-яё_-]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'craftquote-estimate';
}

function exportJson() {
  const blob = new Blob(
    [JSON.stringify(project, null, 2)],
    { type: 'application/json;charset=utf-8' }
  );

  downloadBlob(blob, `${safeFilename(project.name)}.json`);
}

function csvCell(value) {
  const string = String(value ?? '');
  return `"${string.replace(/"/g, '""')}"`;
}

function exportCsv() {
  const rows = [[
    'Раздел',
    'Наименование',
    'Количество / часы',
    'Цена / ставка',
    'Примечание',
    'Сумма'
  ]];

  project.panels.forEach((row) => {
    const result = calculatePanelRow(row);

    rows.push([
      'Плитный материал',
      row.name,
      row.quantity,
      row.sheetPrice,
      `${result.estimatedSheets} лист.; площадь деталей ${result.partAreaM2.toFixed(3)} м²`,
      result.panelCost
    ]);

    rows.push([
      'Кромка',
      row.name,
      result.edgeMeters,
      row.edgePricePerMeter,
      'погонные метры',
      result.edgeCost
    ]);
  });

  project.fittings.forEach((row) => {
    rows.push([
      'Фурнитура',
      row.name,
      row.quantity,
      row.unitPrice,
      '',
      calculateSimpleRow(row)
    ]);
  });

  project.labor.forEach((row) => {
    rows.push([
      'Работы',
      row.name,
      row.hours,
      row.hourlyRate,
      'часы',
      calculateLaborRow(row)
    ]);
  });

  project.extras.forEach((row) => {
    rows.push([
      'Прочие расходы',
      row.name,
      row.quantity,
      row.unitPrice,
      '',
      calculateSimpleRow(row)
    ]);
  });

  const estimate = calculateEstimate(project);

  rows.push(['ИТОГО', '', '', '', 'Себестоимость', estimate.directCost]);
  rows.push(['ИТОГО', '', '', '', 'Наценка', estimate.markupAmount]);
  rows.push(['ИТОГО', '', '', '', 'Налог', estimate.taxAmount]);
  rows.push(['ИТОГО', '', '', '', 'Цена для клиента', estimate.total]);

  const csv = '\ufeff' +
    rows.map((row) => row.map(csvCell).join(';')).join('\r\n');

  downloadBlob(
    new Blob([csv], { type: 'text/csv;charset=utf-8' }),
    `${safeFilename(project.name)}.csv`
  );
}

function validateImportedProject(data) {
  if (!data || typeof data !== 'object' || data.version !== 1) {
    throw new Error('Неподдерживаемый формат файла.');
  }

  const sections = ['panels', 'fittings', 'labor', 'extras'];

  for (const key of sections) {
    if (!Array.isArray(data[key]) || data[key].length > 500) {
      throw new Error(`Некорректный список: ${key}.`);
    }

    data[key] = data[key].map((row) => {
      if (!row || typeof row !== 'object') {
        throw new Error(`Некорректная строка в ${key}.`);
      }

      const template = templates[key]();
      const clean = { id: makeId() };

      for (const field of Object.keys(template)) {
        if (field === 'id') continue;

        clean[field] = typeof template[field] === 'string'
          ? String(row[field] ?? '').slice(0, 100)
          : Math.max(0, toNumber(row[field], template[field]));
      }

      return clean;
    });
  }

  const validCurrencies = ['RUB', 'EUR', 'USD', 'GBP'];

  return {
    version: 1,
    id: makeId(),
    name: String(data.name ?? '').slice(0, 100),
    client: String(data.client ?? '').slice(0, 100),
    currency: validCurrencies.includes(data.currency) ? data.currency : 'RUB',
    markupPercent: Math.max(0, toNumber(data.markupPercent)),
    taxPercent: Math.min(100, Math.max(0, toNumber(data.taxPercent))),
    notes: String(data.notes ?? '').slice(0, 1000),
    panels: data.panels,
    fittings: data.fittings,
    labor: data.labor,
    extras: data.extras,
  };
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
      project = validateImportedProject(JSON.parse(String(reader.result)));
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
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return;

    project = validateImportedProject(JSON.parse(saved));
  } catch (error) {
    console.warn('CraftQuote could not load the saved draft:', error);
    project = emptyProject();
  }
}

function startNewProject() {
  const hasContent =
    project.name ||
    project.client ||
    project.notes ||
    ['panels', 'fittings', 'labor', 'extras']
      .some((key) => project[key].length);

  if (
    hasContent &&
    !confirm(
      'Создать новую смету? Текущий черновик будет заменён. ' +
      'Сначала скачайте JSON, если хотите его сохранить.'
    )
  ) {
    return;
  }

  project = emptyProject();
  render();
  persist();
}

document.addEventListener('click', (event) => {
  const add = event.target.closest('[data-add]');

  if (add) {
    addRow(add.dataset.add);
  }

  const remove = event.target.closest('[data-delete]');

  if (remove) {
    const { delete: section, index } = remove.dataset;

    if (Object.hasOwn(templates, section)) {
      project[section].splice(Number(index), 1);
      render();
      scheduleSave();
    }
  }
});

document.addEventListener('input', handleInput);
document.addEventListener('change', handleInput);

$('#new-project').addEventListener('click', startNewProject);
$('#print-quote').addEventListener('click', () => window.print());
$('#export-csv').addEventListener('click', exportCsv);
$('#save-json').addEventListener('click', exportJson);

$('#load-json').addEventListener('click', () => {
  $('#json-file').click();
});

$('#json-file').addEventListener('change', (event) => {
  importJson(event.target.files?.[0]);
  event.target.value = '';
});

loadDraft();
render();
