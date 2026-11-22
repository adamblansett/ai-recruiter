import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { DemoProvider } from '../../context/DemoContext';
import { JobsPage } from '../Jobs';

describe('JobsPage Integration Flow', () => {
  beforeEach(() => {
    localStorage.setItem('ai_recruiter_demo_mode', 'true');
  });

  it('loads opportunities, performs dynamic vector search, and opens studio modals', async () => {
    render(
      <DemoProvider>
        <JobsPage />
      </DemoProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Staff Backend Engineer - Core Infrastructure/i)).toBeInTheDocument();
    });

    const vectorInput = screen.getByPlaceholderText(/Offline Accelerated Vector Search/i);
    fireEvent.change(vectorInput, { target: { value: 'Kafka' } });

    await waitFor(() => {
      expect(screen.getByText(/Ranked Semantic Vector Matches/i)).toBeInTheDocument();
      expect(screen.getByText(/offline vector query/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Schedule Assistant/i }));
    expect(screen.getByText(/Multi-Calendar Conflict Resolver & Scheduling Assistant/i)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(/Close Schedule Assistant/i));

    fireEvent.click(screen.getByRole('button', { name: /Code Sandbox/i }));
    expect(screen.getByText(/Live Technical Coding Sandbox & Python REPL/i)).toBeInTheDocument();
  });
});
