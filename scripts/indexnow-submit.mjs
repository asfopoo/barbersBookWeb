// Sends the pages that changed in a release to IndexNow (src/indexnow.ts).
// Run by .github/workflows/indexnow.yml once a production release is live.
//
//   DEPLOYED_COMMIT   the release that just went live
//   --dry-run         show what would be sent and send nothing
//   SITE_URL          only with --dry-run: read another copy of the site
//
// The list comes from the live site itself (/indexnow.json, written by the
// build), so what is sent is what is really there.
const ENDPOINT = 'https://api.indexnow.org/indexnow'
const LIVE = 'https://www.thebarbersbook.com'

const dryRun = process.argv.includes('--dry-run')
const site = dryRun && process.env.SITE_URL ? process.env.SITE_URL : LIVE
const commit = process.env.DEPLOYED_COMMIT ?? ''
const sleep = (ms) => new Promise((done) => setTimeout(done, ms))

// The host can say "live" a little before every edge has the new files.
async function listForThisRelease() {
  for (let attempt = 1; attempt <= 12; attempt += 1) {
    try {
      const res = await fetch(`${site}/indexnow.json?release=${commit}-${attempt}`, { signal: AbortSignal.timeout(15_000) })
      if (res.ok) {
        const list = await res.json()
        if (dryRun || list.commit === commit) return list
        console.log(`live site is on ${String(list.commit).slice(0, 7) || 'an unnamed release'}, waiting for ${commit.slice(0, 7)}`)
      } else {
        console.log(`no list yet (${res.status})`)
      }
    } catch (error) {
      console.log(`could not read the list: ${error.message}`)
    }
    if (attempt < 12) await sleep(15_000)
  }
  return null
}

const list = await listForThisRelease()
if (!list) {
  // A newer release went live first; its own run sends what changed.
  console.log('The live site is not on this release. Nothing sent.')
  process.exit(0)
}

// Only this site's own pages, whatever the file says.
const own = (url) => typeof url === 'string' && url.startsWith(`${LIVE}/`)
const urlList = Array.isArray(list.urlList) ? list.urlList.filter(own) : []
if (list.host !== new URL(LIVE).host || typeof list.key !== 'string' || !own(list.keyLocation)) {
  console.error('The list does not name this site. Nothing sent.')
  process.exit(1)
}
if (urlList.length === 0) {
  console.log('No page changed in this release. Nothing sent.')
  process.exit(0)
}

console.log(`${urlList.length} page(s) changed:`)
for (const url of urlList) console.log(`  ${url}`)
if (dryRun) {
  console.log('Dry run. Nothing sent.')
  process.exit(0)
}

const res = await fetch(ENDPOINT, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: list.host, key: list.key, keyLocation: list.keyLocation, urlList }),
  signal: AbortSignal.timeout(30_000),
})
console.log(`IndexNow answered ${res.status}`)
// 200: taken. 202: taken, the key file is still being checked.
if (res.status !== 200 && res.status !== 202) {
  console.error((await res.text()).slice(0, 500))
  process.exit(1)
}
