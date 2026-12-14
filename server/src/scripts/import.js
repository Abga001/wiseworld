// Run job imports once:  npm run import
// Options:  --source=nhs   --source=reed   --source=adzuna   (or several: --source=reed,adzuna)
//           --sample (prints one raw advert from each feed)
const mongoose = require('mongoose');
const config = require('../config');
const Opportunity = require('../models/Opportunity');
const { runImports } = require('../importers');

async function main() {
  const args = process.argv.slice(2);
  const sourceArg = args.find((a) => a.startsWith('--source='));
  const sources = sourceArg ? sourceArg.split('=')[1].split(',') : undefined;
  const sample = args.includes('--sample');

  await mongoose.connect(config.mongoUrl);
  await Opportunity.init(); // make sure indexes exist
  const summary = await runImports({ sources, sample });
  const live = await Opportunity.countDocuments({ status: 'live' });
  console.log('\n[import] done:', JSON.stringify(summary, null, 2));
  console.log(`[import] live opportunities now: ${live}`);
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('[import] failed:', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
