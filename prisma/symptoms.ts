/** Plain-language symptoms and explanations, written for someone who does not
 *  know what a "digitiser" is. Shown on the problem-selection step. */
export const SYMPTOMS: Record<string, { symptoms: string[]; explainer: string }> = {
  display: {
    symptoms: [
      'Glass is cracked but touch still works',
      'Screen is black, but the phone rings or vibrates',
      'Coloured lines, patches or flickering',
      'Touch does not respond in some areas',
      'Half the screen is dead',
    ],
    explainer:
      'On almost every modern phone the glass, the display panel and the touch layer are glued together as one unit, so even a small crack means the whole assembly is replaced. That is why a cracked screen costs far more than it looks like it should.',
  },
  battery: {
    symptoms: [
      'Drops from 100% to 20% within a few hours',
      'Switches off suddenly even with charge left',
      'Back cover is bulging or the screen is lifting',
      'Gets very hot while charging',
      'Only works while plugged in',
    ],
    explainer:
      'Batteries wear out after roughly 500 full charges, usually 2 to 3 years. A swollen battery is a safety risk and should be replaced immediately. Replacement is one of the cheapest repairs and often makes an old phone usable again.',
  },
  'charging-port': {
    symptoms: [
      'Cable has to be held at an angle to charge',
      'Charges very slowly or stops and starts',
      'Not detected by the computer',
      'Port is full of lint or looks damaged',
      'Phone does not charge at all with a known-good cable',
    ],
    explainer:
      'Most charging problems are the port, not the battery. Try a different cable first. If several cables fail, the port needs replacing - on many phones it is a small board that unplugs, which keeps the cost low.',
  },
  'back-glass': {
    symptoms: [
      'Back panel is cracked or shattered',
      'Glass pieces are coming loose',
      'Frame is bent or dented',
      'Wireless charging stopped working',
    ],
    explainer:
      'Cosmetic on most phones, but sharp edges can cut and loose glass can let in dust and water. On glass-back phones it is bonded with adhesive and heat, so it is a slower job than it appears.',
  },
  'rear-camera': {
    symptoms: [
      'Photos are blurry no matter how you focus',
      'Camera glass over the lens is cracked',
      'Black screen when the camera opens',
      'Visible shaking or rattling noise',
      'Spots or haze on every photo',
    ],
    explainer:
      'Often only the small protective glass over the lens is broken, which is cheap to replace. The expensive repair is the camera module itself. A technician should check which one it is before quoting.',
  },
  'front-camera': {
    symptoms: [
      'Selfie camera shows black',
      'Blurred or hazy selfies',
      'Face unlock stopped working',
      'App crashes when switching to front camera',
    ],
    explainer:
      'The front camera usually sits on the same flex cable as the earpiece and sensors, so an unrelated fault can sometimes be fixed in the same job.',
  },
  speaker: {
    symptoms: [
      'No sound from the loudspeaker',
      'Sound is crackly or distorted',
      'Caller cannot hear you',
      'You cannot hear the caller on the earpiece',
      'Sound only works on headphones',
    ],
    explainer:
      'Often just blocked by dust and fixed by cleaning. If cleaning does not help, the speaker or microphone unit is replaced - a quick, low-cost job.',
  },
  biometrics: {
    symptoms: [
      'Fingerprint stopped recognising you',
      'Face unlock says it cannot be set up',
      'Worked until the screen was replaced',
      'Sensor area feels warm or unresponsive',
    ],
    explainer:
      'This part is electronically paired to your phone at the factory for security. Replacing it outside an authorised centre usually disables the feature permanently, even with a genuine part. Read the warning on the results page before deciding.',
  },
  'power-volume-button': {
    symptoms: [
      'Button is stuck in or feels loose',
      'Have to press very hard',
      'Volume changes on its own',
      'Phone restarts randomly',
    ],
    explainer:
      'A small flex cable along the side of the frame. Inexpensive, but the phone has to be opened to reach it.',
  },
  motherboard: {
    symptoms: [
      'Completely dead, no charging light',
      'Stuck on the logo or restarting in a loop',
      'Fell in water or got wet',
      'Gets very hot and switches off',
      'No signal or no SIM detected',
    ],
    explainer:
      'The most serious and expensive repair. If the phone was in water, switch it off and do NOT charge it - get it opened and cleaned quickly, because corrosion spreads for days afterwards. Always ask for a diagnosis before paying for a board swap.',
  },
}

Object.assign(SYMPTOMS, {
  'laptop-display': {
    symptoms: [
      'Screen is cracked or has ink-like black patches',
      'Vertical or horizontal lines',
      'Screen stays black but the laptop is running',
      'Flickers or dims on its own',
      'Only works at certain hinge angles',
    ],
    explainer:
      'If it only fails at certain angles, the display cable may be the fault rather than the panel - far cheaper. Ask the technician to test the cable first.',
  },
  'laptop-battery': {
    symptoms: [
      'Backup dropped to under an hour',
      'Shows "plugged in, not charging"',
      'Laptop dies instantly when unplugged',
      'Base is swollen or the trackpad is lifting',
    ],
    explainer:
      'A swollen laptop battery pushes up the trackpad and keyboard and must be replaced promptly. Most laptops take a standard replacement; MacBooks are glued in and cost more.',
  },
  'laptop-keyboard': {
    symptoms: [
      'Some keys do not type',
      'Keys repeat or stick',
      'Liquid was spilled on it',
      'Backlight stopped working',
    ],
    explainer:
      'After a spill, switch off and turn the laptop upside down immediately. On most Windows laptops the keyboard is a cheap separate part; on MacBooks it is built into the top case, which is much more expensive.',
  },
  'dc-jack': {
    symptoms: [
      'Charger only works when held in position',
      'Charging light flickers',
      'Port feels loose or wobbly',
      'Burning smell near the port',
    ],
    explainer:
      'Usually caused by pulling the cable at an angle over time. Needs soldering on many models, so it is not a DIY job.',
  },
  ssd: {
    symptoms: [
      'Everything is very slow',
      'Storage is always full',
      'Drive not detected at startup',
      'Files disappearing or corrupting',
    ],
    explainer:
      'An upgrade as much as a repair - moving an old laptop from a hard disk to an SSD is the single biggest speed improvement available. Back up your data before any drive work.',
  },
  ram: {
    symptoms: [
      'Freezes with several tabs open',
      'Blue screen or random restarts',
      'Very slow when switching apps',
    ],
    explainer:
      'Cheap and quick on laptops with accessible slots. Soldered memory - most thin laptops and all MacBooks - cannot be upgraded at all.',
  },
  hinge: {
    symptoms: [
      'Lid feels loose or will not stay open',
      'Cracked plastic near the hinge',
      'Screen bezel separating from the lid',
      'Creaking or grinding when opening',
    ],
    explainer:
      'Fix this early. A broken hinge tears the display cable and cracks the lid, turning a small repair into a screen replacement.',
  },
  trackpad: {
    symptoms: [
      'Click does not register',
      'Cursor jumps or freezes',
      'One corner does not respond',
      'Trackpad is raised or bulging',
    ],
    explainer:
      'A bulging trackpad almost always means a swollen battery underneath - get the battery checked, not just the trackpad.',
  },
  'cooling-fan': {
    symptoms: [
      'Very loud fan noise',
      'Gets hot and shuts down',
      'Slows down heavily while gaming',
      'Fan does not spin at all',
    ],
    explainer:
      'Often just dust, cleared by a cleaning and fresh thermal paste. If the fan bearing has failed it is replaced - an inexpensive part.',
  },
  'laptop-motherboard': {
    symptoms: [
      'No power at all, no lights',
      'Powers on but nothing on screen',
      'Liquid was spilled inside',
      'Burning smell or visible scorch marks',
    ],
    explainer:
      'The most expensive laptop repair, often close to the value of an older machine. Get a written diagnosis and quote before approving. If liquid was involved, do not try to power it on.',
  },
})
