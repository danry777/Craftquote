/**
 * CraftQuote calculation engine.
 *
 * Dimensions: millimetres.
 * Areas: square metres.
 * Currency: selected by the user.
 *
 * Material calculation is an area-based estimate,
 * not an automatic cutting-layout optimizer.
 */

export function toNumber(value, fallback = 0) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : fallback;
  }

  if (typeof value !== 'string' || value.trim() === '') {
    return fallback;
  }

  const parsed = Number(value.replace(',', '.'));

  return Number.isFinite(parsed) ? parsed : fallback;
}

function nonNegative(value) {
  return Math.max(0, toNumber(value));
}

export function calculatePanelRow(row = {}) {
  const widthMm = nonNegative(row.widthMm);
  const heightMm = nonNegative(row.heightMm);
  const quantity = nonNegative(row.quantity);

  const sheetWidthMm = nonNegative(row.sheetWidthMm);
  const sheetHeightMm = nonNegative(row.sheetHeightMm);
  const sheetPrice = nonNegative(row.sheetPrice);

  const wastePercent = nonNegative(row.wastePercent);
  const edgeMetersPerUnit = nonNegative(row.edgeMetersPerUnit);
  const edgePricePerMeter = nonNegative(row.edgePricePerMeter);

  const validSheet = sheetWidthMm > 0 && sheetHeightMm > 0;

  const partAreaM2 =
    (widthMm * heightMm * quantity) / 1_000_000;

  const sheetAreaM2 = validSheet
    ? (sheetWidthMm * sheetHeightMm) / 1_000_000
    : 0;

  const estimatedSheets =
    validSheet && partAreaM2 > 0
      ? Math.ceil(
          (partAreaM2 * (1 + wastePercent / 100)) /
          sheetAreaM2
        )
      : 0;

  const panelCost = estimatedSheets * sheetPrice;

  const edgeMeters = edgeMetersPerUnit * quantity;
  const edgeCost = edgeMeters * edgePricePerMeter;

  return {
    partAreaM2,
    sheetAreaM2,
    estimatedSheets,
    panelCost,
    edgeMeters,
    edgeCost,
    total: panelCost + edgeCost,
    validSheet
  };
}

export function calculateSimpleRow(row = {}) {
  return (
    nonNegative(row.quantity) *
    nonNegative(row.unitPrice)
  );
}

export function calculateLaborRow(row = {}) {
  return (
    nonNegative(row.hours) *
    nonNegative(row.hourlyRate)
  );
}

export function calculateEstimate(project = {}) {
  const panels = Array.isArray(project.panels)
    ? project.panels
    : [];

  const fittings = Array.isArray(project.fittings)
    ? project.fittings
    : [];

  const labor = Array.isArray(project.labor)
    ? project.labor
    : [];

  const extras = Array.isArray(project.extras)
    ? project.extras
    : [];

  const panelDetails = panels.map(calculatePanelRow);

  const panelMaterials = panelDetails.reduce(
    (sum, item) => sum + item.panelCost,
    0
  );

  const edgeBanding = panelDetails.reduce(
    (sum, item) => sum + item.edgeCost,
    0
  );

  const hardware = fittings.reduce(
    (sum, row) => sum + calculateSimpleRow(row),
    0
  );

  const laborCost = labor.reduce(
    (sum, row) => sum + calculateLaborRow(row),
    0
  );

  const otherCosts = extras.reduce(
    (sum, row) => sum + calculateSimpleRow(row),
    0
  );

  const directCost =
    panelMaterials +
    edgeBanding +
    hardware +
    laborCost +
    otherCosts;

  const markupPercent = nonNegative(project.markupPercent);
  const taxPercent = nonNegative(project.taxPercent);

  const markupAmount =
    directCost * markupPercent / 100;

  const taxableAmount =
    directCost + markupAmount;

  const taxAmount =
    taxableAmount * taxPercent / 100;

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
    panelDetails
  };
}
