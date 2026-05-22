import { NextRequest, NextResponse } from 'next/server';
import { executeCode } from '@/lib/execute-code';

export async function POST(req: NextRequest) {
  try {
    const { code, language } = await req.json();

    if (!code) {
      return NextResponse.json({ error: 'No code provided' }, { status: 400 });
    }

    const lang = language?.toLowerCase() || 'javascript';

    if (lang === 'html') {
      return NextResponse.json({
        output: null,
        error: null,
        previewMode: 'html',
      });
    }

    const { output, error } = await executeCode(code, lang);
    return NextResponse.json({ output, error });
  } catch (error: unknown) {
    console.error('Execute API error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message, output: null }, { status: 500 });
  }
}
