import OpenAI from "openai";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "Image generation is disabled" }, { status: 503 });
  }

  try {
    const openai = new OpenAI();
    const body = await req.json();
    const { name, atk, hp, biome } = body;

    const prompt = `
Pixel art RPG enemy.
Name: ${name}
Biome: ${biome}
Attack: ${atk}
HP: ${hp}
Style: 2D pixel sprite, retro game, transparent background, high contrast, centered character.
`;

    const image = await openai.images.generate({
      model: "gpt-image-1",
      prompt,
      size: "1024x1024",
    });

    const result = image.data?.[0];
    const imageUrl = result?.url ?? (result?.b64_json && `data:image/png;base64,${result.b64_json}`);
    if (!imageUrl) throw new Error("No image returned");
    return NextResponse.json({ imageUrl });
  } catch (error) {
    console.error("IMAGE API ERROR:", error);
    return NextResponse.json(
      { error: "Failed to generate image" },
      { status: 500 }
    );
  }
}


