import { describe, expect, it } from 'vitest';
import { toSafeHttpUrl } from '../url';

describe('toSafeHttpUrl', () => {
  it('allows valid http and https URLs', () => {
    expect(toSafeHttpUrl('https://boards.greenhouse.io/anthropic/jobs/123')).toBe(
      'https://boards.greenhouse.io/anthropic/jobs/123'
    );
    expect(toSafeHttpUrl('  http://localhost:8000/test  ')).toBe('http://localhost:8000/test');
  });

  it('rejects javascript, data, file, and malformed URLs', () => {
    expect(toSafeHttpUrl('javascript:alert(1)')).toBeNull();
    expect(toSafeHttpUrl('DATA:text/html,<script>alert(1)</script>')).toBeNull();
    expect(toSafeHttpUrl('file:///etc/passwd')).toBeNull();
    expect(toSafeHttpUrl('not a url')).toBeNull();
    expect(toSafeHttpUrl('')).toBeNull();
    expect(toSafeHttpUrl(null)).toBeNull();
  });
});
