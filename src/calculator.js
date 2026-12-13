export function toNumber(value, fallback = 0) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : fallback;
  }
  if (typeof value !== 'string' || value.trim() === '') return fallback;

  const parsed = Number(value.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : fallback;
}

const nn = (value) => Math.max(0, toNumber(value));

export function calculatePanelRow(row = {}) {
  const quantity = nn(row.quantity);
  const sheetWidthMm = nn(row.sheetWidthMm);
  const sheetHeightMm = nn(row.sheetHeightMm);
  const price = nn(row.price);
  const sheetAreaM2 = sheetWidthMm * sheetHeightMm / 1_000_000;

  const priceMode = row.priceMode === 'm2' ? 'm2' : 'sheet';
  const unitCost = priceMode === 'm2'
    ? sheetAreaM2 * price
    : price;

  const panelCost = quantity * unitCost;

  return {
    quantity,
    sheetAreaM2,
    unitCost,
    panelCost,
    total: panelCost,
    validSheet: sheetAreaM2 > 0
  };
}

export function calculateEdgeRow(row = {}) {
  const meters = nn(row.meters);
  const pricePerMeter = nn(row.pricePerMeter);
  const total = meters * pricePerMeter;

  return { meters, pricePerMeter, total };
}

export function calculateSimpleRow(row = {}) {
  return nn(row.quantity) * nn(row.unitPrice);
}

export function calculateLaborRow(row = {}, context = {}) {
  if (row.mode === 'fixed') {
    return nn(row.amount);
  }

  if (row.mode === 'percent') {
    const base = nn(context.base);
    return base * nn(row.percent) / 100;
  }

  return nn(row.hours) * nn(row.hourlyRate);
}

export function calculateEstimate(project = {}) {
  const panels = Array.isArray(project.panels) ? project.panels : [];
  const edges = Array.isArray(project.edges) ? project.edges : [];
  const fittings = Array.isArray(project.fittings) ? project.fittings : [];
  const labor = Array.isArray(project.labor) ? project.labor : [];
  const extras = Array.isArray(project.extras) ? project.extras : [];

  const panelDetails = panels.map(calculatePanelRow);
  const edgeDetails = edges.map(calculateEdgeRow);

  const panelMaterials = panelDetails.reduce(
    (sum, row) => sum + row.panelCost, 0
  );

  const edgeBanding = edgeDetails.reduce(
    (sum, row) => sum + row.total, 0
  );

  const hardware = fittings.reduce(
    (sum, row) => sum + calculateSimpleRow(row), 0
  );

  const otherCosts = extras.reduce(
    (sum, row) => sum + calculateSimpleRow(row), 0
  );

  const fixedLabor = labor.reduce((sum, row) => {
    return sum + (row.mode === 'percent'
      ? 0
      : calculateLaborRow(row));
  }, 0);

  const baseWithoutPercent =
    panelMaterials + edgeBanding + hardware + otherCosts + fixedLabor;

  const markupPercent = nn(project.markupPercent);
  const taxPercent = nn(project.taxPercent);

  const markupFactor = 1 + markupPercent / 100;
  const taxFactor = 1 + taxPercent / 100;

  const percentRows = labor.filter(row => row.mode === 'percent');

  let coefficient = 0;

  for (const row of percentRows) {
    let factor = 1;

    if (row.base === 'markup') {
      factor = markupFactor;
    } else if (row.base === 'final') {
      factor = markupFactor * taxFactor;
    }

    coefficient += nn(row.percent) / 100 * factor;
  }

  const laborWarning = coefficient >= 0.999999;
  const percentLaborTotal = laborWarning
    ? 0
    : coefficient * baseWithoutPercent / (1 - coefficient);

  const percentBase = baseWithoutPercent + percentLaborTotal;

  const laborDetails = labor.map(row => {
    if (row.mode !== 'percent') {
      return calculateLaborRow(row);
    }

    let factor = 1;

    if (row.base === 'markup') {
      factor = markupFactor;
    } else if (row.base === 'final') {
      factor = markupFactor * taxFactor;
    }

    return laborWarning
      ? 0
      : nn(row.percent) / 100 * factor * percentBase;
  });

  const laborCost = fixedLabor + percentLaborTotal;
  const directCost = baseWithoutPercent + percentLaborTotal;

  const markupAmount = directCost * markupPercent / 100;
  const taxableAmount = directCost + markupAmount;
  const taxAmount = taxableAmount * taxPercent / 100;

  return {
    panelMaterials,
    edgeBanding,
    hardware,
    laborCost,
    otherCosts,
    directCost,
    markupAmount,
    taxAmount,
    total: taxableAmount + taxAmount,
    panelDetails,
    edgeDetails,
    laborDetails,
    laborWarning
  };
}
