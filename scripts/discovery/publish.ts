import { releaseFiles, verifyLive } from './release'

const action = process.argv[2]
if (action === 'manifest') {
  console.log(JSON.stringify(releaseFiles()))
} else if (action === 'verify') {
  const pages = await verifyLive()
  console.log(`Verified ${Object.keys(pages).length} published pages.`)
} else {
  throw new Error('Specify manifest or verify.')
}
