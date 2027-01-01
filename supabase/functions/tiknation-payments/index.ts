const headers = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};

Deno.serve((req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        ...headers,
        "Access-Control-Allow-Origin": "https://goofytechwiz.github.io",
        "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
      },
    });
  }

  return new Response(JSON.stringify({
    error: "TikNation is a free community. Payment processing is disabled. No payment was taken.",
  }), {
    status: 410,
    headers: {
      ...headers,
      "Access-Control-Allow-Origin": "https://goofytechwiz.github.io",
    },
  });
});
