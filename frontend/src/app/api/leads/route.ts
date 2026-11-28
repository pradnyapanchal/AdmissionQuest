import { NextRequest, NextResponse } from 'next/server';

interface LeadData {
  name: string;
  phone: string;
  email: string;
  category: string;
  state: string;
  session?: string;
  consent: boolean;
  institutionId?: string;
  courseId?: string;
  level?: string;
  createdAt: string;
}

const memoryLeads: LeadData[] = [];

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, phone, email, category, state, session, consent, institutionId, courseId, level } = body;

    if (!name || !phone || !email || !category || !state || !consent) {
      return NextResponse.json(
        { error: 'All required fields (Name, Phone, Email, Category, State, Consent) must be provided.' },
        { status: 400 }
      );
    }

    const lead: LeadData = {
      name,
      phone,
      email,
      category,
      state,
      session: session || '2027-28',
      consent: !!consent,
      institutionId,
      courseId,
      level,
      createdAt: new Date().toISOString()
    };

    memoryLeads.push(lead);

    return NextResponse.json({
      success: true,
      message: 'Thank you! Your free counselling request has been recorded. Our senior academic counsellor will reach out within 24 hours.',
      leadId: `LEAD-${Date.now()}`
    }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: 'Failed to submit counselling lead' }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    totalLeads: memoryLeads.length,
    leads: memoryLeads
  });
}
