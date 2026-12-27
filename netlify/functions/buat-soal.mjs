export default async (req) => {
  if (req.method !== "POST") {
    return Response.json({ error: "Gunakan metode POST." }, { status: 405 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "GEMINI_API_KEY belum diatur di Environment Variables server." },
      { status: 500 }
    );
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Format data tidak valid." }, { status: 400 });
  }

  const topik = typeof body?.topik === "string" ? body.topik.trim() : "";
  if (!topik) {
    return Response.json({ error: "Topik tidak boleh kosong." }, { status: 400 });
  }

  const prompt = `Kamu adalah guru matematika SMA. Buatkan soal singkat sesuai permintaan berikut dalam bahasa Indonesia beserta pembahasan sangat ringkas:\n\n${topik}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          model: "GANTI_DENGAN_MODEL_ID_CEPAT",
          input: prompt,
          store: false
        }),
        signal: controller.signal
      }
    );

    const data = await response.json();

    if (!response.ok) {
      const pesan = data?.error?.message || `HTTP ${response.status}`;
      return Response.json(
        { error: `Permintaan ke Gemini gagal: ${pesan}` },
        { status: response.status }
      );
    }

    const steps = Array.isArray(data.steps) ? data.steps : [];
    const hasil = steps
      .filter((step) => step.type === "model_output")
      .flatMap((step) => (Array.isArray(step.content) ? step.content : []))
      .filter((item) => item.type === "text" && typeof item.text === "string")
      .map((item) => item.text)
      .join("\n")
      .trim();

    return Response.json({ hasil: hasil || "Model tidak mengembalikan teks." });
  } catch (err) {
    if (err.name === "AbortError") {
      return Response.json(
        { error: "Server AI sedang lambat atau sibuk. Silakan klik Buat Soal lagi sebentar lagi." },
        { status: 504 }
      );
    }
    return Response.json(
      { error: "Gagal menghubungi Gemini API: " + err.message },
      { status: 500 }
    );
  } finally {
    clearTimeout(timer);
  }
};

export const config = {
  path: "/api/buat-soal"
};
