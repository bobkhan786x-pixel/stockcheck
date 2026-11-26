const PRODUCTS = {
  "original": {
    name: "PS5 Original Disc",
    url: "https://direct.playstation.com/en-gb/buy-consoles/certified-refurbished-playstation5-console"
  },
  "slim-disc": {
    name: "PS5 Slim Disc",
    url: "https://www.playstation.com/en-gb/ps5/certified-refurbished-ps5-slim/"
  },
  "slim-digital": {
    name: "PS5 Slim Digital",
    url: "https://www.playstation.com/en-gb/ps5/certified-refurbished-ps5-slim-digital-edition/"
  }
};

exports.handler = async function(event) {
  const model = event.queryStringParameters && event.queryStringParameters.model;
  const product = PRODUCTS[model];
  if (!product) return respond(400, {status:"unknown", message:"Unknown console model."});

  try {
    const response = await fetch(product.url, {
      method: "GET",
      redirect: "follow",
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml"
      },
      signal: AbortSignal.timeout(15000)
    });

    const checkedAt = new Date().toISOString();
    if (!response.ok) {
      return respond(502, {
        status:"unknown", model, message:`Sony returned HTTP ${response.status}.`,
        checkedAt, productUrl:product.url
      });
    }

    const html = await response.text();
    const plain = html
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;|&#160;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&#pound;|&pound;/gi, "£")
      .replace(/\s+/g, " ")
      .toLowerCase();

    // Prefer structured product availability where Sony exposes it.
    let structuredAvailability = "";
    for (const match of html.matchAll(/"availability"\s*:\s*"([^"]+)"/gi)) {
      structuredAvailability += " " + match[1].toLowerCase();
    }

    let status = "unknown";
    let message = "Sony's page did not expose a clear stock signal.";

    const outPhrases = [
      "currently out of stock", "out of stock", "temporarily unavailable",
      "not available", "sold out"
    ];
    const inPhrases = [
      "instock", "in stock", "add to cart", "add to basket"
    ];

    if (/outofstock|soldout|discontinued/.test(structuredAvailability) ||
        outPhrases.some(p => plain.includes(p))) {
      status = "out_of_stock";
      message = "Sony's page indicates this console is out of stock.";
    } else if (/schema.org\/instock|schema.org\/limitedavailability/.test(structuredAvailability)) {
      status = "in_stock";
      message = "Sony's structured product data indicates availability. Confirm on Sony before purchasing.";
    } else if (inPhrases.some(p => plain.includes(p))) {
      status = "in_stock";
      message = "A purchase signal appears on Sony's page. Confirm the live product page and checkout.";
    }

    const pageUpdated = getPageDate(response.headers, html);
    const priceMatch = plain.match(/£\s?(\d{2,4}(?:\.\d{2})?)/);
    return respond(200, {
      status, model, name: product.name, message, checkedAt,
      pageUpdated,
      lastModifiedHeader: response.headers.get("last-modified") || null,
      serverDate: response.headers.get("date") || null,
      price: priceMatch ? `£${priceMatch[1]}` : null,
      productUrl: product.url,
      disclaimer: "Unofficial checker. Page signals may be cached or incomplete; verify availability directly with Sony."
    });
  } catch (error) {
    return respond(502, {
      status:"unknown", model,
      message:"Could not reach Sony right now. It may be a temporary network issue or an automated-request restriction.",
      checkedAt:new Date().toISOString()
    });
  }
};

function getPageDate(headers, html) {
  const lastModified = headers.get("last-modified");
  if (lastModified && !Number.isNaN(Date.parse(lastModified))) return new Date(lastModified).toISOString();
  const patterns = [
    /<meta[^>]+property=["']article:modified_time["'][^>]+content=["']([^"']+)/i,
    /<meta[^>]+name=["']last-modified["'][^>]+content=["']([^"']+)/i,
    /"dateModified"\s*:\s*"([^"]+)"/i,
    /"lastModified"\s*:\s*"([^"]+)"/i
  ];
  for (const pattern of patterns) {
    const m = html.match(pattern);
    if (m && !Number.isNaN(Date.parse(m[1]))) return new Date(m[1]).toISOString();
  }
  return null;
}

function respond(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type":"application/json; charset=utf-8",
      "Cache-Control":"no-store, no-cache, must-revalidate"
    },
    body:JSON.stringify(body)
  };
}
