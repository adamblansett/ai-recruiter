import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ApplicationAutofillModal } from '../ApplicationAutofillModal';
import { CodingSandboxModal, CODING_PROBLEMS } from '../CodingSandboxModal';
import { ScheduleAssistantModal } from '../ScheduleAssistantModal';
import { SystemDesignWhiteboardModal } from '../SystemDesignWhiteboardModal';
import { ExecutivePitchDeckModal } from '../ExecutivePitchDeckModal';
import type { AutofillPreview, AutofillResult, JobOpportunity } from '../../../types/jobs';

const sampleJob: JobOpportunity = {
  id: 'job-dd-01',
  company_name: 'Datadog',
  company_domain: 'datadoghq.com',
  title: 'Staff Backend Engineer',
  location: 'Remote (US)',
  remote_type: 'REMOTE',
  employment_type: 'FULL_TIME',
  min_salary: 215000,
  max_salary: 260000,
  currency: 'USD',
  source_adapter: 'Greenhouse',
  source_url: 'https://boards.greenhouse.io/datadog/jobs/5912849',
  raw_description: 'High-throughput Kafka telemetry platform.',
  pipeline_stage: 'QUALIFIED',
  discovered_at: '2026-11-22T00:00:00Z',
};

const samplePreview: AutofillPreview = {
  application_id: 'app-dd-001',
  job_id: 'job-dd-01',
  job_title: 'Staff Backend Engineer',
  company_name: 'Datadog',
  ats_platform: 'greenhouse',
  application_url: sampleJob.source_url,
  fields: [
    { field_id: 'first_name', field_label: 'First Name', field_type: 'text', value: 'Adam' },
    {
      field_id: 'custom_interest',
      field_label: 'Why Datadog?',
      field_type: 'textarea',
      value: '10+ years distributed systems mastery.',
      is_custom_question: true,
    },
  ],
  resume_filename: 'Adam_Blansett_Staff_Backend_Resume.pdf',
  cover_letter_preview: 'Dear Datadog Team...',
  safety_status: 'READY_FOR_CONFIRMATION',
  dry_run: true,
  submission_warning: 'CONFIRMATION REQUIRED',
};

describe('Studio Components', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('enforces affirmative confirmation before submitting in ApplicationAutofillModal', () => {
    const onSubmit = vi.fn();
    const onConfirmedChange = vi.fn();

    const { rerender } = render(
      <ApplicationAutofillModal
        isOpen={true}
        job={sampleJob}
        loading={false}
        preview={samplePreview}
        result={null}
        confirmed={false}
        submitting={false}
        customAnswers={{ custom_interest: '10+ years distributed systems mastery.' }}
        onClose={vi.fn()}
        onDismissResult={vi.fn()}
        onConfirmedChange={onConfirmedChange}
        onAnswerChange={vi.fn()}
        onSubmit={onSubmit}
      />
    );

    const submitBtn = screen.getByRole('button', { name: /Confirm & Submit Application/i });
    expect(submitBtn).toBeDisabled();

    const checkbox = screen.getByRole('checkbox');
    fireEvent.click(checkbox);
    expect(onConfirmedChange).toHaveBeenCalledWith(true);

    rerender(
      <ApplicationAutofillModal
        isOpen={true}
        job={sampleJob}
        loading={false}
        preview={samplePreview}
        result={null}
        confirmed={true}
        submitting={false}
        customAnswers={{ custom_interest: '10+ years distributed systems mastery.' }}
        onClose={vi.fn()}
        onDismissResult={vi.fn()}
        onConfirmedChange={onConfirmedChange}
        onAnswerChange={vi.fn()}
        onSubmit={onSubmit}
      />
    );

    const enabledBtn = screen.getByRole('button', { name: /Confirm & Submit Application/i });
    expect(enabledBtn).not.toBeDisabled();
    fireEvent.click(enabledBtn);
    expect(onSubmit).toHaveBeenCalledTimes(1);

    const receiptResult: AutofillResult = {
      success: true,
      application_id: 'app-dd-001',
      job_id: 'job-dd-01',
      company_name: 'Datadog',
      job_title: 'Staff Backend Engineer',
      status: 'SUBMITTED',
      submitted_at: '2026-11-22T12:00:00Z',
      confirmation_receipt_id: 'REC-GREENHOUSE-TEST99',
      message: 'Dispatched cleanly',
      submitted_fields_count: 13,
    };

    rerender(
      <ApplicationAutofillModal
        isOpen={true}
        job={sampleJob}
        loading={false}
        preview={samplePreview}
        result={receiptResult}
        confirmed={true}
        submitting={false}
        customAnswers={{}}
        onClose={vi.fn()}
        onDismissResult={vi.fn()}
        onConfirmedChange={onConfirmedChange}
        onAnswerChange={vi.fn()}
        onSubmit={onSubmit}
      />
    );

    expect(screen.getByText(/REC-GREENHOUSE-TEST99/i)).toBeInTheDocument();
  });

  it('switches all 4 CodingSandboxModal problems and fails invalid code', async () => {
    render(<CodingSandboxModal isOpen={true} onClose={vi.fn()} />);

    const editor = screen.getByLabelText(/Python Solution Editor/i) as HTMLTextAreaElement;
    expect(editor.value).toContain('class TokenBucketRateLimiter');

    fireEvent.click(screen.getByRole('button', { name: /O\(1\) LRU Cache/i }));
    expect(editor.value).toContain('class LRUCache');
    expect(editor.value).toContain('def put(');

    fireEvent.click(screen.getByRole('button', { name: /Run Code & Test Cases/i }));
    await waitFor(() => {
      expect(screen.getByText(/Automated Test Suite \(4\/4 Passed\)/i)).toBeInTheDocument();
    });

    // Break code -> tests must fail (0/4 Passed)
    fireEvent.change(editor, { target: { value: 'SYNTAX_ERROR def broken(' } });
    fireEvent.click(screen.getByRole('button', { name: /Run Code & Test Cases/i }));
    await waitFor(() => {
      expect(screen.getByText(/Automated Test Suite \(0\/4 Passed\)/i)).toBeInTheDocument();
    });

    // Switch remaining problems
    fireEvent.click(screen.getByRole('button', { name: /Idempotent Consumer Queue/i }));
    expect(editor.value).toBe(CODING_PROBLEMS.idempotent_worker.starterCode);
    fireEvent.click(screen.getByRole('button', { name: /Async Event Batcher/i }));
    expect(editor.value).toBe(CODING_PROBLEMS.event_batcher.starterCode);
  });

  it('checks calendar conflicts and displays email response in ScheduleAssistantModal', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          has_conflict: true,
          conflict_reason: 'Conflicts with Daily Architecture Standup (9:00 AM – 10:00 AM EST).',
          proposed_time_slot: '2026-11-24 at 09:30 AM EST',
          recommended_alternative_slots: [
            { date_label: 'Tuesday, Nov 24', start_time: '1:00 PM', end_time: '4:30 PM', timezone: 'EST', slot_type: 'FREE' },
          ],
          email_response_snippet: 'Hi Elena Rostova, could we move to 1:00 PM EST?',
          candidate_timezone: 'EST',
        }),
      } as unknown as Response)
    );

    render(<ScheduleAssistantModal isOpen={true} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /Check Conflicts & Resolve Slots/i }));

    await waitFor(() => {
      expect(screen.getByText(/Calendar Conflict Detected/i)).toBeInTheDocument();
      expect(screen.getByText(/Hi Elena Rostova/i)).toBeInTheDocument();
    });
  });

  it('switches templates in SystemDesignWhiteboardModal and navigates ExecutivePitchDeckModal slides', () => {
    render(<SystemDesignWhiteboardModal isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByText(/Component Specification: KAFKA/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Local Agentic AI & Guardrails/i }));
    expect(screen.getByText(/Component Specification: LLM/i)).toBeInTheDocument();

    render(<ExecutivePitchDeckModal isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByText(/Slide 1 \/ 5/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Next Slide/i }));
    expect(screen.getByText(/Slide 2 \/ 5/i)).toBeInTheDocument();
  });
});
