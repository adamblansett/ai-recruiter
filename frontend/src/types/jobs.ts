export interface JobOpportunity {
  id: string;
  company_name: string | null;
  company_domain: string | null;
  title: string;
  location: string;
  remote_type: string;
  employment_type: string;
  min_salary: number | null;
  max_salary: number | null;
  currency: string;
  source_adapter: string;
  source_url: string;
  raw_description: string;
  pipeline_stage: string;
  discovered_at: string;
}

export interface DiscoveryResult {
  discovered_count: number;
  new_ingested_count: number;
  duplicate_count: number;
  sources_polled: string[];
}

export interface EvaluationResult {
  id: string;
  overall_score: number;
  technical_match_score: number;
  seniority_fit_score: number;
  compensation_fit_score: number | null;
  recommendation: string;
  mandatory_skills_met: string[];
  preferred_skills_met: string[];
  missing_qualifications: string[];
  strengths: string[];
  potential_concerns: string[];
  rationale_markdown: string;
  ai_provider: string;
  ai_model: string;
}

export interface InterviewPrepQuestion {
  category: string;
  question: string;
  difficulty: string;
  talking_points: string[];
  relevant_experience_tie_in: string;
}

export interface StarTalkingPoint {
  theme: string;
  situation_task: string;
  action: string;
  result: string;
  skills_demonstrated: string[];
}

export interface ReverseInterviewQuestion {
  category: string;
  question: string;
  intended_insight: string;
}

export interface InterviewPrepPlan {
  job_id: string;
  job_title: string;
  company_name: string;
  company_tech_focus: string;
  recommended_focus_areas: string[];
  technical_questions: InterviewPrepQuestion[];
  star_talking_points: StarTalkingPoint[];
  reverse_interview_questions: ReverseInterviewQuestion[];
}

export interface ModelBenchmarkEntry {
  provider: string;
  model_name: string;
  overall_score: number;
  technical_score: number;
  recommendation: string;
  latency_ms: number;
  tokens_used: number;
  estimated_cost_usd: number;
  verdict_highlight: string;
}

export interface ModelBenchmarkComparisonResponse {
  job_id: string;
  job_title: string;
  company_name: string;
  benchmarks: ModelBenchmarkEntry[];
  consensus_recommendation: string;
}

export interface CounterTargets {
  target_base_salary: number;
  target_equity_annual: number;
  target_sign_on_bonus: number;
  target_first_year_tc: number;
}

export interface OfferEvaluationResult {
  company_name: string;
  role_title: string;
  first_year_tc: number;
  recurring_annual_tc: number;
  baseline_diff_base: number;
  market_percentile: string;
  recommendation: string;
  verdict_summary: string;
  leverage_points: string[];
  counter_targets: CounterTargets;
  counter_offer_email_script: string;
  talking_points_phone: string[];
}

export interface CompanyLeadership {
  name: string;
  role: string;
  background: string;
}

export interface CompanyDossier {
  job_id: string;
  company_name: string;
  domain: string | null;
  industry: string;
  funding_stage: string;
  engineering_scale: string;
  primary_tech_stack: string[];
  engineering_blog_highlights: string[];
  interview_process_notes: string;
  leadership: CompanyLeadership[];
  strategic_candidate_positioning: string;
}

export interface CompOfferPackage {
  id: string;
  company_name: string;
  role_title: string;
  stage: string;
  base_salary: number;
  equity_annual: number;
  equity_4yr_total: number;
  bonus_annual: number;
  sign_on: number;
  vesting_schedule: string;
  remote_stipend: number;
  learning_budget: number;
  match_401k: number;
}

export interface MockInterviewQuestion {
  session_id: string;
  job_id: string;
  company_name: string;
  job_title: string;
  interviewer_persona: string;
  track: string;
  round_number: number;
  question: string;
  scenario_context: string;
  recommended_focus_areas: string[];
}

export interface MockAnswerEvaluation {
  session_id: string;
  round_number: number;
  overall_score: number;
  technical_rigor_score: number;
  tradeoff_depth_score: number;
  star_structure_score: number;
  verdict: string;
  strengths: string[];
  areas_for_improvement: string[];
  ideal_answer_outline: string;
  follow_up_question: string | null;
}

export interface NegotiationOffer {
  base_salary: number;
  equity_annual: number;
  sign_on_bonus: number;
  first_year_tc: number;
}

export interface NegotiationScenario {
  session_id: string;
  job_id: string;
  company_name: string;
  role_title: string;
  recruiter_persona: string;
  round_number: number;
  current_offer: NegotiationOffer;
  target_compensation: NegotiationOffer;
  recruiter_objection: string;
  tactical_hints: string[];
}

export interface NegotiationEvaluation {
  session_id: string;
  round_number: number;
  leverage_score: number;
  firmness_score: number;
  value_optimization_score: number;
  overall_tactical_score: number;
  verdict: string;
  strengths: string[];
  tactical_critique: string[];
  model_counter_script: string;
  recruiter_counter_response: string;
  revised_offer: NegotiationOffer;
}

export interface AutofillFormField {
  field_id: string;
  field_label: string;
  field_type: string;
  value: string;
  required?: boolean;
  is_custom_question?: boolean;
  ai_synthesized?: boolean;
}

export interface AutofillPreview {
  application_id: string;
  job_id: string;
  job_title: string;
  company_name: string;
  ats_platform: string;
  application_url?: string | null;
  fields: AutofillFormField[];
  resume_filename: string;
  cover_letter_preview?: string | null;
  safety_status: string;
  dry_run: boolean;
  submission_warning: string;
}

export interface AutofillResult {
  success: boolean;
  application_id: string;
  job_id: string;
  company_name: string;
  job_title: string;
  status: string;
  submitted_at: string;
  confirmation_receipt_id: string;
  message: string;
  submitted_fields_count: number;
}

export interface CalendarSlot {
  date_label: string;
  start_time: string;
  end_time: string;
  timezone: string;
  slot_type: string;
}

export interface ConflictResolutionResult {
  has_conflict: boolean;
  conflict_reason: string | null;
  proposed_time_slot: string;
  recommended_alternative_slots: CalendarSlot[];
  email_response_snippet: string;
  candidate_timezone: string;
}

export interface VectorSearchResult {
  doc_id: string;
  title: string;
  snippet: string;
  similarity_score: number;
  match_percentage: string;
  metadata?: {
    job_id?: string;
    company_name?: string;
    job_title?: string;
    min_salary?: number | null;
    location?: string;
    pipeline_stage?: string;
    source?: string;
  };
}
