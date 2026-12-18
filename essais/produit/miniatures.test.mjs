import test from 'node:test'
import assert from 'node:assert/strict'
import {PNG} from 'pngjs'
import {miniatures} from '../../packages/mcp/miniatures.mjs'

test('Les vignettes réunissent les lectures simultanées et conservent les proportions sans modifier le PNG',async()=>{
  const mini=miniatures()
  const source=new PNG({width:960,height:540})
  source.data.fill(255)
  const octets=PNG.sync.write(source)
  let lectures=0
  const lire=async()=>{lectures++;return octets}
  const [une,deux]=await Promise.all([mini('meme.png',lire),mini('meme.png',lire)])
  assert.equal(lectures,1)
  assert.equal(une,deux)
  const vignette=PNG.sync.read(une)
  assert.deepEqual([vignette.width,vignette.height],[240,135])
  assert.equal(PNG.sync.read(octets).width,960)
  assert.equal(await mini('manque.png',async()=>undefined),undefined)
  assert(await mini('manque.png',lire))
})
