// Vercel serverless function — proxies stencil generation requests to Replicate.
// The Replicate API token NEVER touches the browser; it lives only in this
// server-side environment variable, set in the Vercel dashboard.
//
// Required env vars (set in Vercel → Project → Settings → Environment Variables):
//   REPLICATE_API_TOKEN     your Replicate token (rotate the one you pasted in chat
//                            before using it here — treat it as compromised)
//   REPLICATE_MODEL_VERSION the specific model version hash, copied from the
//                            "API" tab of whichever Replicate model you choose.
//                            A good starting point for photo -> line drawing is
//                            cjwbw/informative-drawings — but model availability
//                            and version hashes change, so confirm the current
//                            version on replicate.com before deploying.

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const { image } = req.body || {};
  if (!image) {
    res.status(400).json({ error: 'Missing "image" in request body (base64 or data URL).' });
    return;
  }

  const token = process.env.REPLICATE_API_TOKEN;
  const modelVersion = process.env.REPLICATE_MODEL_VERSION;

  if (!token || !modelVersion) {
    res.status(500).json({ error: 'Server is missing REPLICATE_API_TOKEN or REPLICATE_MODEL_VERSION env vars.' });
    return;
  }

  const imageInput = image.startsWith('data:') ? image : `data:image/png;base64,${image}`;

  try {
    const createResponse = await fetch('https://api.replicate.com/v1/predictions', {
      method: 'POST',
      headers: {
        'Authorization': `Token ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        version: modelVersion,
        input: { image: imageInput }
      })
    });

    if (!createResponse.ok) {
      const detail = await createResponse.text();
      res.status(502).json({ error: 'Replicate rejected the request.', detail });
      return;
    }

    let prediction = await createResponse.json();

    // Replicate predictions are async — poll until it finishes.
    const maxAttempts = 40;       // ~60s ceiling at 1.5s/attempt
    const pollDelayMs = 1500;
    let attempts = 0;

    while (
      prediction.status !== 'succeeded' &&
      prediction.status !== 'failed' &&
      prediction.status !== 'canceled' &&
      attempts < maxAttempts
    ) {
      await new Promise(resolve => setTimeout(resolve, pollDelayMs));
      const pollResponse = await fetch(prediction.urls.get, {
        headers: { 'Authorization': `Token ${token}` }
      });
      prediction = await pollResponse.json();
      attempts++;
    }

    if (prediction.status !== 'succeeded') {
      res.status(502).json({
        error: 'Generation did not complete in time.',
        status: prediction.status,
        detail: prediction.error || null
      });
      return;
    }

    const output = Array.isArray(prediction.output) ? prediction.output[0] : prediction.output;
    res.status(200).json({ url: output });

  } catch (err) {
    res.status(500).json({ error: 'Unexpected server error.', detail: err.message });
  }
}
