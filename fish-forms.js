// Species display references; their anatomical sections, fins and pigments live
// in scripts/fish/forms.json. Actual lengths come from the individual animal.
// lengthCm is the reference in centimetres, length its legible size in floor
// tiles. Height and breadth are fractions of that display length, including fins.
// pace counts circuits per second; beat counts strokes per second. level, climb
// and span are fractions of the water column and available swimming space.
export const FISH_FORMS = {
  tang: {
    lengthCm:19, length:.58, height:.58, breadth:.48, style:'graze',
    pace:.058, surge:.55, beat:1.30, level:.43, climb:.29, span:.81
  },
  clown: {
    lengthCm:7, length:.39, height:.49, breadth:.56, style:'hover',
    pace:.103, surge:.89, beat:1.48, level:.32, climb:.29, span:.51
  },
  ray: {
    lengthCm:95, length:.97, height:.27, breadth:1.00, style:'glide',
    pace:.041, surge:.33, beat:.72, level:.21, climb:.29, span:.91
  },
  shark: {
    lengthCm:420, length:1.45, height:.49, breadth:.70, style:'cruise',
    pace:.029, surge:.19, beat:.59, level:.46, climb:.20, span:.95
  },
  jelly: {
    lengthCm:16, length:.44, height:1.1, breadth:.83, style:'pulse',
    pace:.016, surge:.27, beat:.47, level:.52, climb:.61, span:.48
  },
  carp: {
    lengthCm:36, length:.84, height:.48, breadth:.52, style:'cruise',
    pace:.034, surge:.38, beat:.83, level:.31, climb:.25, span:.88
  },
  tetra: {
    lengthCm:3, length:.32, height:.40, breadth:.37, style:'shoal',
    pace:.071, surge:.51, beat:1.7, level:.41, climb:.22, span:.73
  },
  arowana: {
    lengthCm:36, length:.84, height:.30, breadth:.48, style:'surface',
    pace:.035, surge:.24, beat:.88, level:.86, climb:.055, span:.93
  },
  discus: {
    lengthCm:10, length:.46, height:.81, breadth:.43, style:'scull',
    pace:.046, surge:.42, beat:1.43, level:.49, climb:.13, span:.60
  },
  guppy: {
    lengthCm:2.8, length:.29, height:.41, breadth:.33, style:'dart',
    pace:.115, surge:.88, beat:2.38, level:.65, climb:.16, span:.55
  },
  bichir: {
    lengthCm:19, length:.61, height:.24, breadth:.39, style:'bottom',
    pace:.039, surge:.54, beat:1.14, level:.085, climb:.055, span:.82
  },
  bannerfish: {
    lengthCm:12, length:.52, height:1.10, breadth:.40, style:'reef',
    pace:.066, surge:.40, beat:1.22, level:.55, climb:.21, span:.81
  },
  cardinalfish: {
    lengthCm:5, length:.35, height:.66, breadth:.39, style:'station',
    pace:.040, surge:.89, beat:1.76, level:.41, climb:.055, span:.26
  }
};
