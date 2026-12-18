const TOROB_WEBHOOK_URL =
  "https://api.torob.com/update/webhook/v1/";

const MAX_ITEMS_PER_REQUEST = 100;

function normalizeWebhookItem(item) {
  const pageUrl = String(item?.page_url || "").trim();
  const pageUnique = String(item?.page_unique || "").trim();

  if (!pageUrl || !pageUnique) {
    return null;
  }

  let parsedUrl;

  try {
    parsedUrl = new URL(pageUrl);
  } catch {
    return null;
  }

  if (
    parsedUrl.protocol !== "http:" &&
    parsedUrl.protocol !== "https:"
  ) {
    return null;
  }

  return {
    page_url: pageUrl,
    page_unique: pageUnique,
  };
}

function validateSameHost(items) {
  if (items.length <= 1) {
    return true;
  }

  const firstHost = new URL(items[0].page_url).host;

  return items.every((item) => {
    return new URL(item.page_url).host === firstHost;
  });
}

function splitIntoBatches(items, batchSize) {
  const batches = [];

  for (let index = 0; index < items.length; index += batchSize) {
    batches.push(items.slice(index, index + batchSize));
  }

  return batches;
}

async function sendTorobWebhookBatch(items) {
  const token = process.env.TOROB_WEBHOOK_TOKEN;

  if (!token) {
    throw new Error(
      "TOROB_WEBHOOK_TOKEN is not configured"
    );
  }

  const response = await fetch(TOROB_WEBHOOK_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      items,
    }),
  });

  let data = null;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const errorMessage =
      data?.error ||
      `Torob webhook failed with status ${response.status}`;

    throw new Error(errorMessage);
  }

  return data;
}

export async function notifyTorobProducts(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return {
      success: true,
      sent: 0,
      batches: 0,
    };
  }

  const normalizedItems = items
    .map(normalizeWebhookItem)
    .filter(Boolean);

  if (normalizedItems.length === 0) {
    throw new Error(
      "No valid products were provided for Torob webhook"
    );
  }

  const uniqueItems = Array.from(
    new Map(
      normalizedItems.map((item) => [
        item.page_unique,
        item,
      ])
    ).values()
  );

  if (!validateSameHost(uniqueItems)) {
    throw new Error(
      "All Torob webhook page URLs must have the same host"
    );
  }

  const batches = splitIntoBatches(
    uniqueItems,
    MAX_ITEMS_PER_REQUEST
  );

  const results = [];

  for (const batch of batches) {
    const result = await sendTorobWebhookBatch(batch);

    results.push({
      count: batch.length,
      response: result,
    });
  }

  return {
    success: true,
    sent: uniqueItems.length,
    batches: results.length,
    results,
  };
}
