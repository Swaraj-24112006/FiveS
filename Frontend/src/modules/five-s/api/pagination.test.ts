import assert from 'node:assert/strict';
import test from 'node:test';
import { fetchAllPages, type PagedResponse } from './pagination.ts';

test('fetchAllPages follows DRF next links through api path and collects all 120 tickets', async () => {
  const allTickets = Array.from({ length: 120 }, (_, i) => ({
    id: i + 1,
    code: `CAPA-${String(i + 1).padStart(3, '0')}`,
  }));

  const requestedPaths: string[] = [];
  const mockFetchPage = async (path: string): Promise<PagedResponse<{ id: number; code: string }>> => {
    requestedPaths.push(path);
    const url = new URL(path, 'http://localhost');
    const page = Number(url.searchParams.get('page') || '1');
    const pageSize = 50;
    const start = (page - 1) * pageSize;
    const slice = allTickets.slice(start, start + pageSize);
    const hasNext = start + pageSize < allTickets.length;
    const nextUrl = hasNext
      ? `http://127.0.0.1:8009/api/v1/five-s/tickets/?page=${page + 1}&shift=A`
      : null;

    return {
      count: allTickets.length,
      next: nextUrl,
      previous: null,
      results: slice,
    };
  };

  const collected = await fetchAllPages(mockFetchPage, '/tickets/', { shift: 'A' });
  assert.equal(collected.length, 120);
  assert.equal(collected[0].code, 'CAPA-001');
  assert.equal(collected[119].code, 'CAPA-120');
  assert.deepEqual(requestedPaths, [
    '/tickets/?shift=A',
    '/tickets/?shift=A&page=2',
    '/tickets/?shift=A&page=3',
  ]);
});
