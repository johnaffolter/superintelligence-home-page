import { generateReviewPass } from '../lib/reviewer-pass.mjs';

const { code, grant, expires } = generateReviewPass(Number(process.argv[2] ?? 24));
console.log(`Append this grant to REVIEW_ACCESS_GRANTS (comma-separated):\n${grant}\n\nShare only this pass privately with your reviewer:\n${code}\n\nExpires: ${new Date(expires * 1000).toISOString()}`);
