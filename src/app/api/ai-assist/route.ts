import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { prompt, context, action } = await req.json();

    if (!prompt) {
      return NextResponse.json({ error: "Prompt is required" }, { status: 400 });
    }

    // Use z-ai-web-dev-sdk for LLM
    const { createLLM } = await import("z-ai-web-dev-sdk");
    const llm = createLLM();

    const systemPrompt = `You are a helpful AI writing assistant integrated into a markdown editor called CollabMD. 
You help users improve their writing, summarize documents, generate outlines, and answer questions about their content.
Always respond with clean, well-formatted markdown when appropriate.
Be concise and practical in your responses.
For "improve" actions, return the improved markdown directly without explanations.
For "summarize" actions, provide a brief 2-4 paragraph summary.
For "outline" actions, provide a structured markdown outline with headings.`;

    const fullPrompt = context
      ? `${prompt}\n\n---\nDocument content:\n${context.substring(0, 8000)}`
      : prompt;

    const response = await llm.chat({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: fullPrompt },
      ],
      maxTokens: 2000,
    });

    return NextResponse.json({
      response: typeof response === "string" ? response : JSON.stringify(response),
    });
  } catch (error) {
    console.error("AI assist error:", error);
    return NextResponse.json(
      { error: "Failed to generate response" },
      { status: 500 }
    );
  }
}
