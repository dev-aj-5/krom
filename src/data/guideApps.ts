export interface GuideStep {
  num: string
  title: string
  detail: string
}

export interface FolderPath {
  os: 'macOS' | 'Windows'
  path: string
}

export interface GuideApp {
  id: string
  name: string
  shortName: string
  methodLabel: string
  tagline: string
  steps: GuideStep[]
  gotcha: string
  folderPaths?: FolderPath[]
  /** Replace with e.g. '/guides/capcut.jpg' once you drop your screenshot into public/guides/ */
  mediaSrc?: string
  placeholder: {
    filePath: string
    dimensions: string
    caption: string
  }
}

export const GUIDE_APPS: GuideApp[] = [
  {
    id: 'davinci-resolve',
    name: 'DaVinci Resolve',
    shortName: 'Resolve',
    methodLabel: 'LUT Folder | Node Tree',
    tagline: 'Best control, cleanest color pipeline. Load once and reuse across every project.',
    steps: [
      {
        num: '01',
        title: 'Open your LUT folder',
        detail: 'Go to Project Settings (gear icon, bottom right) → Color Management → scroll to Lookup Tables and click "Open LUT Folder."',
      },
      {
        num: '02',
        title: 'Drop in the .cube file',
        detail: 'Create a folder named KROM inside it and paste your downloaded .cube file there.',
      },
      {
        num: '03',
        title: 'Refresh the list',
        detail: 'Back in Resolve, click "Update Lists" right next to Open LUT Folder, then hit Save.',
      },
      {
        num: '04',
        title: 'Apply on a dedicated node',
        detail: 'In the Color page, create a node after your basic exposure/balance node (Alt+S / Option+S), right-click it → LUTs → KROM → select your grade.',
      },
      {
        num: '05',
        title: 'Dial Key Output if needed',
        detail: 'Too heavy on a bright shot? Open the Key palette (circle icon) and pull Key Output Gain down to 0.55–0.75.',
      },
    ],
    gotcha: 'Put KROM after your basic exposure and white balance node. Never put it on node 1 before balancing, or you’ll be grading a crooked base.',
    folderPaths: [
      { os: 'macOS', path: '/Library/Application Support/Blackmagic Design/DaVinci Resolve/LUT/KROM' },
      { os: 'Windows', path: 'C:\\ProgramData\\Blackmagic Design\\DaVinci Resolve\\Support\\LUT\\KROM' },
    ],
    mediaSrc: '/guides/resolve-guide.mp4',
    placeholder: {
      filePath: 'public/guides/resolve-guide.jpg',
      dimensions: '1600×1000 JPG/PNG or short 1080p MP4',
      caption: 'Show: Color page node tree with LUTs → KROM menu open',
    },
  },
  {
    id: 'premiere-pro',
    name: 'Premiere Pro',
    shortName: 'Premiere',
    methodLabel: 'Lumetri Color | Creative Folder',
    tagline: 'Install your .cube files once so they live right inside the Creative tab. No browsing every project.',
    steps: [
      {
        num: '01',
        title: 'Close Premiere Pro first',
        detail: 'Quit Premiere Pro completely before dropping any files in, otherwise it won’t detect the new LUTs on load.',
      },
      {
        num: '02',
        title: 'Open the Lumetri Creative LUTs folder',
        detail: 'On macOS: Finder → Applications → Adobe Premiere Pro → right-click the .app → Show Package Contents → Contents → Lumetri → LUTs → Creative. (On Windows, copy the path below.)',
      },
      {
        num: '03',
        title: 'Drop in your .cube file',
        detail: 'Drag and drop (or copy-paste) your downloaded KROM .cube file straight into the Creative folder.',
      },
      {
        num: '04',
        title: 'Reopen Premiere and apply',
        detail: 'Launch Premiere Pro, select your clip on the timeline, open Lumetri Color → Creative, and pick your LUT from the Look dropdown.',
      },
      {
        num: '05',
        title: 'Back up your favorite LUTs',
        detail: 'Yearly Premiere updates install into a fresh app folder and won’t carry over LUTs saved inside the old .app package. Keep copies in a safe drive/folder.',
      },
    ],
    gotcha: 'Always drop KROM into Creative → Look (NOT Basic Correction → Input LUT). Want them to survive yearly updates? Use the persistent Common/LUTs/Creative folder instead.',
    folderPaths: [
      { os: 'macOS', path: '/Applications/Adobe Premiere Pro 2025/Adobe Premiere Pro 2025.app/Contents/Lumetri/LUTs/Creative' },
      { os: 'Windows', path: 'C:\\Program Files\\Adobe\\Adobe Premiere Pro 2025\\Lumetri\\LUTs\\Creative' },
    ],
    mediaSrc: '/guides/premiere-guide.mp4',
    placeholder: {
      filePath: 'public/guides/premiere-guide.jpg',
      dimensions: '1600×1000 JPG/PNG or short 1080p MP4',
      caption: 'Show: Contents → Lumetri → LUTs → Creative folder + Creative → Look dropdown',
    },
  },
  {
    id: 'final-cut-pro',
    name: 'Final Cut Pro',
    shortName: 'Final Cut',
    methodLabel: 'Effects | Custom LUT',
    tagline: 'Clean drag-and-drop workflow with instant Mix slider control.',
    steps: [
      {
        num: '01',
        title: 'Open Effects Browser',
        detail: 'Select your clip on the timeline and press Cmd+5 to open the Effects browser.',
      },
      {
        num: '02',
        title: 'Drag on Custom LUT',
        detail: 'Search "Custom LUT" under the Color category and drag it onto your clip (or an Adjustment Layer).',
      },
      {
        num: '03',
        title: 'Import your .cube file',
        detail: 'In the Video Inspector, open the LUT dropdown → "Choose Custom LUT..." and select your KROM .cube file.',
      },
      {
        num: '04',
        title: 'Check Input / Output & Mix',
        detail: 'Leave Input and Output set to Rec. 709 (since KROM handles Log decoding if you picked it in Pro Studio). Use the Mix slider to dial strength.',
      },
    ],
    gotcha: 'If you already decoded S-Log3/C-Log/V-Log inside KROM Pro Editor, do NOT add a second camera LUT on top. It’ll double-contrast the image.',
    folderPaths: [
      { os: 'macOS', path: '~/Library/Application Support/ProApps/Custom LUTs' },
    ],
    mediaSrc: '/guides/finalcut-guide.mp4',
    placeholder: {
      filePath: 'public/guides/finalcut-guide.jpg',
      dimensions: '1600×1000 JPG/PNG or short 1080p MP4',
      caption: 'Show: Video Inspector with Custom LUT effect + Mix slider',
    },
  },
  {
    id: 'capcut',
    name: 'CapCut',
    shortName: 'CapCut',
    methodLabel: 'Direct Import | Zero Folders',
    tagline: 'No hunting through system folders. Import the .cube straight from the timeline toolbar.',
    steps: [
      {
        num: '01',
        title: 'Open Adjustments → LUTs',
        detail: 'Click "Adjustments" in the top toolbar, then pick "LUTs" in the left sidebar.',
      },
      {
        num: '02',
        title: 'Import your .cube file',
        detail: 'Click "Import a LUT (.cube)" and pick the file you just downloaded from KROM Studio.',
      },
      {
        num: '03',
        title: 'Drop it above your timeline',
        detail: 'Drag the imported LUT onto the track directly above your clips to grade multiple shots cleanly as one layer.',
      },
      {
        num: '04',
        title: 'Balance with Strength',
        detail: 'Select the LUT layer and pull the Strength slider (right panel) between 55% and 85% to sit naturally with your footage.',
      },
    ],
    gotcha: 'Drag the LUT as its own layer above your video instead of baking it onto a single clip. That makes A/B toggling and tweaking intensity across cuts effortless.',
    mediaSrc: '/guides/capcut-guide.mp4',
    placeholder: {
      filePath: 'public/guides/capcut-guide.jpg',
      dimensions: '1600×1000 JPG/PNG or short 1080p MP4',
      caption: 'Show: Adjustments → LUTs → Import a LUT (.cube) + timeline layer',
    },
  },
  {
    id: 'after-effects',
    name: 'After Effects',
    shortName: 'After Effects',
    methodLabel: 'Utility | Apply Color LUT',
    tagline: 'Simple one-effect drop for motion work, titles, and VFX shots.',
    steps: [
      {
        num: '01',
        title: 'Open Effects & Presets',
        detail: 'Select your clip in the timeline and open the Effects & Presets panel on the right.',
      },
      {
        num: '02',
        title: 'Search "lut" → Apply Color LUT',
        detail: 'Under Utility, grab "Apply Color LUT" and drag it directly onto your clip (or an Adjustment Layer if grading multiple layers at once).',
      },
      {
        num: '03',
        title: 'Choose your .cube file',
        detail: 'After Effects immediately opens a file picker. Select your KROM .cube file and click Open.',
      },
      {
        num: '04',
        title: 'Dial intensity if needed',
        detail: 'To soften the grade, use an Adjustment Layer above your footage and press T to lower its Opacity (55–85%).',
      },
    ],
    gotcha: 'Apply Color LUT works in your comp’s active color space. For predictable results matching KROM’s preview, keep Project Settings color working space on Rec. 709 Gamma 2.4 or None.',
    folderPaths: [
      { os: 'macOS', path: '/Library/Application Support/Adobe/Common/LUTs/Creative' },
      { os: 'Windows', path: 'C:\\Program Files\\Adobe\\Common\\LUTs\\Creative' },
    ],
    mediaSrc: '/guides/aftereffects-guide.mp4',
    placeholder: {
      filePath: 'public/guides/aftereffects-guide.jpg',
      dimensions: '1600×1000 JPG/PNG or short 1080p MP4',
      caption: 'Show: Effect Controls with Apply Color LUT on top Adjustment Layer',
    },
  },
]

export const QUICK_FIXES = [
  {
    num: '01',
    title: 'Looks too dark or overly punchy?',
    body: 'Check your Input Profile in Pro Studio. Decoding a normal Rec.709 clip as S-Log3 doubles the contrast and blows out highlights. Default to Rec.709 unless you actually shot Log.',
  },
  {
    num: '02',
    title: 'Color feels too strong on your shot?',
    body: 'Drop the timeline LUT Strength / Intensity / Opacity slider to 50–70% first before tweaking anything else. Most filmic grades breathe better backed off slightly.',
  },
  {
    num: '03',
    title: 'Skin tones drifting weird?',
    body: 'Always balance exposure and white balance before the KROM node or layer, and double-check Skin Guard was toggled ON when you exported.',
  },
]
