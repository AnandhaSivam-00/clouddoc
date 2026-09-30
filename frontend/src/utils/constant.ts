export const CHART_COLOR = {
  bg: '#080810',
  surface: '#0f0f1a',
  card: '#13131f',
  border: 'oklch(0.23, 0.01, 160.21)',
  borderHi: '#2a2a3e',
  text: 'oklch(0.95, 0.02, 164.51)',
  muted: 'oklch(0.63, 0, 174.41)',
  dim: '#32324a',
  accent: '#FF7619',
  accentDim: 'rgba(255,118,25,0.12)',
  blue: 'oklch(62.3% 0.214 259.815)',
  blueDim: 'oklch(40% 0.214 259.815)',
  blueLight: 'oklch(22% 0.156 259.815)',
  cyan: 'oklch(71.5% 0.143 215.221)',
  cyanDim: 'oklch(86.5% 0.127 207.078)',
  cyanLight: 'oklch(33% 0.213 207.078)',
  green: 'oklch(72.3% 0.219 149.579)',
  greenDim: 'oklch(87.1% 0.15 154.449)',
  greenLight: 'oklch(28% 0.15 154.449)',
  orange: 'oklch(64.6% 0.222 41.116)',
  orangeDim: 'oklch(70.5% 0.213 47.604)',
  orangeLight: 'oklch(90.1% 0.076 70.697)',
  red: 'oklch(63.7% 0.237 25.331)',
  redLight: 'oklch(0.1% 0.5 0)',
  redDim: 'oklch(40% 0.237 25.331)',
  purple: 'oklch(60.6% 0.25 292.717)',
  purpleDim: 'oklch(81.1% 0.111 293.571)',
  purpleLight: 'oklch(28.1% 0.1 293.571)',
  yellow: 'oklch(79.5% 0.184 86.047)',
  yellowDim: 'oklch(87.9% 0.169 91.605)',
  yellowLight: 'oklch(40.9% 0.07 91.605)',
};

export const TOOLTIP_STYLE = {
  backgroundColor: "#1a1a2ecc",
  backdropFilter: "blur(10px)",
  border: `1px solid #FFFFFF0D`,
  borderRadius: 8,
  fontSize: 11,
  color: "#868988",
  textTransform: "capitalize",
};

export const AXIS_STYLE = { stroke: "#868988", fontSize: 11 };

export const ACTION_COLOR = {
  // Green varients
  USER_CREATE: {
    text: CHART_COLOR.green,
    bg: CHART_COLOR.greenLight,
    border: CHART_COLOR.greenDim,
  },
  PERMISSION_GRANT: {
    text: CHART_COLOR.green,
    bg: CHART_COLOR.greenLight,
    border: CHART_COLOR.greenDim,
  },
  FILE_CREATE: {
    text: CHART_COLOR.green,
    bg: CHART_COLOR.greenLight,
    border: CHART_COLOR.greenDim,
  },
  FOLDER_CREATE: {
    text: CHART_COLOR.green,
    bg: CHART_COLOR.greenLight,
    border: CHART_COLOR.greenDim,
  },
  FILE_SHARE: {
    text: CHART_COLOR.green,
    bg: CHART_COLOR.greenLight,
    border: CHART_COLOR.greenDim,
  },

  // Yellow varient
  FILE_UPDATE: {
    text: CHART_COLOR.yellow,
    bg: CHART_COLOR.yellowLight,
    border: CHART_COLOR.yellowDim,
  },
  FILE_SHARE_UPDATE: {
    text: CHART_COLOR.yellow,
    bg: CHART_COLOR.yellowLight,
    border: CHART_COLOR.yellowDim,
  },
  USER_UPDATE: {
    text: CHART_COLOR.yellow,
    bg: CHART_COLOR.yellowLight,
    border: CHART_COLOR.yellowDim,
  },
  PERMISSION_UPDATE: {
    text: CHART_COLOR.yellow,
    bg: CHART_COLOR.yellowLight,
    border: CHART_COLOR.yellowDim,
  },
  
  // Cyan varient
  FILE_UPLOAD: {
    text: CHART_COLOR.cyan,
    bg: CHART_COLOR.cyanLight,
    border: CHART_COLOR.cyanDim,
  },
  FILE_DOWNLOAD: {
    text: CHART_COLOR.cyan,
    bg: CHART_COLOR.cyanLight,
    border: CHART_COLOR.cyanDim,
  },
  FOLDER_DOWNLOAD: {
    text: CHART_COLOR.cyan,
    bg: CHART_COLOR.cyanLight,
    border: CHART_COLOR.cyanDim,
  },
  FILE_VIEW: {
    text: CHART_COLOR.cyan,
    bg: CHART_COLOR.cyanLight,
    border: CHART_COLOR.cyanDim,
  },
  
  // Purple varient
  FOLDER_MOVE: {
    text: CHART_COLOR.purple,
    bg: CHART_COLOR.purpleLight,
    border: CHART_COLOR.purpleDim,
  },
  FOLDER_RENAME: {
    text: CHART_COLOR.purple,
    bg: CHART_COLOR.purpleLight,
    border: CHART_COLOR.purpleDim,
  },
  FILE_MOVE: {
    text: CHART_COLOR.purple,
    bg: CHART_COLOR.purpleLight,
    border: CHART_COLOR.purpleDim,
  },
  FILE_RENAME: {
    text: CHART_COLOR.purple,
    bg: CHART_COLOR.purpleLight,
    border: CHART_COLOR.purpleDim,
  },
  
  // Red varient
  FILE_SOFT_DELETE: {
    text: CHART_COLOR.red,
    bg: CHART_COLOR.redLight,
    border: CHART_COLOR.redDim,
  },
  FILE_DELETE: {
    text: CHART_COLOR.red,
    bg: CHART_COLOR.redLight,
    border: CHART_COLOR.redDim,
  },
  FILE_SHARE_DELETE: {
    text: CHART_COLOR.red,
    bg: CHART_COLOR.redLight,
    border: CHART_COLOR.redDim,
  },
  PERMISSION_REVOKE: {
    text: CHART_COLOR.red,
    bg: CHART_COLOR.redLight,
    border: CHART_COLOR.redDim,
  },
  FOLDER_DELETE: {
    text: CHART_COLOR.red,
    bg: CHART_COLOR.redLight,
    border: CHART_COLOR.redDim,
  },
  FOLDER_HARD_DELETE: {
    text: CHART_COLOR.red,
    bg: CHART_COLOR.redLight,
    border: CHART_COLOR.redDim,
  },
  USER_DELETE: {
    text: CHART_COLOR.red,
    bg: CHART_COLOR.redLight,
    border: CHART_COLOR.redDim,
  },

  // Blue varient
  PERMISSION_DENIED: {
    text: CHART_COLOR.blue,
    bg: CHART_COLOR.blueLight,
    border: CHART_COLOR.blueDim,
  },
};

export const DAYS_MAP = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
