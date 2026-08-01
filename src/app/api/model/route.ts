import { NextRequest, NextResponse } from 'next/server';
import { getSetting, setSetting } from '@/lib/db';
import { FREE_MODELS, DEFAULT_MODEL_ID } from '@/lib/models';
import { requireAuth } from '@/lib/auth';

export const runtime = 'nodejs';

function getModelName(modelId: string): string {
  const model = FREE_MODELS.find((m) => m.id === modelId);
  if (model) return model.name;
  const parts = modelId.split('/');
  const lastPart = parts[parts.length - 1] || modelId;
  return lastPart.replace(':free', '').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export async function GET(request: NextRequest) {
  const user = requireAuth(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const storedModelId = getSetting('selected_model');
  const modelId = storedModelId || process.env.OPENROUTER_MODEL || DEFAULT_MODEL_ID;
  const name = getModelName(modelId);

  return NextResponse.json({
    modelId,
    name,
    models: FREE_MODELS,
  });
}

export async function PUT(request: NextRequest) {
  try {
    const user = requireAuth(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await request.json();
    const { modelId } = body as { modelId: string };

    if (!modelId) {
      return NextResponse.json({ error: 'modelId is required' }, { status: 400 });
    }

    const validModel = FREE_MODELS.find((m) => m.id === modelId);
    if (!validModel) {
      return NextResponse.json({ error: 'Invalid model ID' }, { status: 400 });
    }

    setSetting('selected_model', modelId);

    return NextResponse.json({
      modelId,
      name: getModelName(modelId),
    });
  } catch (error) {
    console.error('PUT /api/model error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
