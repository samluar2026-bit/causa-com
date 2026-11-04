import { describe, it, expect } from 'vitest';
import { projectPlanSchema, requireApproval, assertProjectSize, checkProject, bundleProject } from '@/lib/web-project';
describe('Website approval and privacy', () => {
 it('accepts 10 questions and rejects 11', () => {
  const q = { question: 'Color', options: ['Verde', 'Rojo'] };
  expect(projectPlanSchema.safeParse({ title: 'Web', brief: 'Una web', questions: Array(10).fill(q) }).success).toBe(true);
  expect(projectPlanSchema.safeParse({ title: 'Web', brief: 'Una web', questions: Array(11).fill(q) }).success).toBe(false);
 });
 it('requires approval before files are created', () => {
  expect(() => requireApproval(false)).toThrow();
  expect(() => requireApproval(true)).not.toThrow();
 });
 it('rejects secret-bearing environment files', () => {
  expect(() => assertProjectSize({ '.env': 'ANY_KEY=value' })).toThrow();
 });
 it('finds missing files and JavaScript errors', () => {
  const r = checkProject({ 'index.html': '<script src="missing.js"></script>', 'broken.js': 'function {' });
  expect(r.errors.some(e => e.includes('missing.js'))).toBe(true);
  expect(r.errors.some(e => e.includes('broken.js'))).toBe(true);
 });
 it('bundles HTML CSS and JS into an isolated page', () => {
  const html = bundleProject({ 'index.html': '<link rel="stylesheet" href="style.css"><button id="add">Sumar</button><script src="app.js"></script>', 'style.css': 'body{color:green}', 'app.js': 'document.querySelector("#add").textContent="Listo";' });
  expect(html).toContain('body{color:green}');
  expect(html).toContain('textContent="Listo"');
  expect(html).toContain("connect-src 'none'");
 });
});
