const test = require('ava')
const fs = require('fs')
const OpenProps = require('../dist/open-props.cjs')
const OPtokens = require('../open-props.tokens.json')

test('Should have an all included import', t => {
  t.is(Object.keys(OpenProps).length, 1856)
})

test('Import should have animations', async t => {
  t.assert(Object.keys(OpenProps).includes('--animation-fade-in'))
  t.assert(OpenProps.animationFadeIn)
  t.assert(Object.keys(OpenProps).includes('--animation-fade-in-@'))
})

test('Import should have sizes', async t => {
  t.assert(Object.keys(OpenProps).includes('--size-5'))
  t.assert(OpenProps.size5)
})

test('Import should have colors', async t => {
  t.assert(Object.keys(OpenProps).includes('--orange-0'))
  t.assert(OpenProps.orange0)
})

test('Import should have palette', async t => {
  t.assert(Object.keys(OpenProps).includes('--color-1'))
  t.assert(OpenProps.color1)
})

test('Import should have text shadows', t => {
  for (let step = 1; step <= 6; step++) {
    t.assert(Object.keys(OpenProps).includes(`--text-shadow-${step}`))
    t.assert(OpenProps[`textShadow${step}`])
    t.assert(Object.keys(OpenProps).includes(`--text-shadow-strength-${step}`))
    t.assert(OpenProps[`textShadowStrength${step}`])
  }
})

test('Gradient space should be blank but not falsy', async t => {
  // an empty string gets skipped by postcss-jit-props, which breaks every gradient
  t.truthy(OpenProps['--gradient-space'])
  t.is(OpenProps['--gradient-space'].trim(), '')
})

test('JSON Import should have colors', async t => {
  t.is(Object.keys(OPtokens).length, 484)
  t.assert(Object.keys(OPtokens).includes('--orange-0'))
})

test('JSON Import should have types', async t => {
  t.assert(OPtokens['--gray-0'].$type, 'color')
})

test('Should produce a props bundle', async t => {
  t.assert(fs.existsSync('./open-props.min.css'))
})

test('Should produce shadow :host props', async t => {
  t.assert(fs.existsSync('./open-props.shadow.min.css'))
  t.assert(fs.existsSync('./easings.shadow.min.css'))
  t.assert(fs.existsSync('./shadows.shadow.min.css'))
})

test('Should produce normalize files', async t => {
  t.assert(fs.existsSync('./normalize.min.css'))
  t.assert(fs.existsSync('./normalize.light.min.css'))
  t.assert(fs.existsSync('./normalize.dark.min.css'))
})

test('Should produce shadow light/dark files', async t => {
  t.assert(fs.existsSync('./shadows.min.css'))
  t.assert(fs.existsSync('./shadows.light.min.css'))
  t.assert(fs.existsSync('./shadows.dark.min.css'))
})

test('Should produce optional mask props', async t => {
  t.assert(fs.existsSync('./masks.edges.min.css'))
  t.assert(fs.existsSync('./masks.corner-cuts.min.css'))
})

test('Should produce typings files', async t => {
  t.assert(fs.existsSync('./dist/open-props.module.d.ts'))
  t.assert(fs.existsSync('./src/props.sizes.d.ts'))
})

test('Should produce typings for all submodule exports', async t => {
  // Verify type definitions exist for all JavaScript submodule exports
  const submodules = [
    'props.animations',
    'props.aspects',
    'props.borders',
    'props.colors',
    'props.colors-hsl',
    'props.easing',
    'props.fonts',
    'props.gradients',
    'props.media',
    'props.shadows',
    'props.sizes',
    'props.svg',
    'props.zindex',
    'props.masks.edges',
    'props.masks.corner-cuts',
    'props.brand-colors',
    'props.palette',
  ]
  
  for (const submodule of submodules) {
    t.assert(
      fs.existsSync(`./src/${submodule}.d.ts`),
      `Missing type definition for ${submodule}`
    )
  }
})

test('References should be valid', async t => {
  const formatter = new Intl.ListFormat();
  const defined = new Set();
  const referenced = new Set();
  const referencedBy = new Map();

  for (const [prop, value] of Object.entries(OpenProps)) {
    // Add all defined variables to the defined set
    defined.add(prop)

    if (typeof value !== 'string') {
      continue;
    }

    // Find all references to other variables: var(...)
    const matches = value.matchAll(/var\(([^),]+)[^)]*\)/g);

    if (!matches) {
      continue;
    }

    // Add all references to the referenced set
    // Map all references to the prop that references them
    for (const matchArray of matches) {
      const reference = matchArray[1].trim();

      if (reference.startsWith('--gray-chroma') || reference.startsWith('--gray-hue') || reference.startsWith('--color-hue')) {
          continue;
      }

      referenced.add(reference);

      if (!prop.startsWith('--')) {
        continue;
      }

      if (!referencedBy.has(reference)) {
        referencedBy.set(reference, new Set());
      }

      referencedBy.get(reference).add(prop);
    }
  }

  // Check that all referenced variables are defined
  for (const reference of referenced) {
    const referencing = formatter.format(Array.from(referencedBy.get(reference)));

    t.assert(
      defined.has(reference),
      `Variable with name ${reference} was referenced by variable ${referencing}, but is not defined`
    );
  }
})
