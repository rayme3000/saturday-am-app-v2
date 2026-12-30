export const COVERS_R2_BASE_URL =
  'https://pub-180171f859f64aa7aadb7001a6b96e65.r2.dev/collectable-books/covers';

export interface IssuePreset {
  id: string;
  label: string;
  title: string;
  spineBrand: 'am' | 'pm';
  bookFormat: 'tankobon' | 'magazine' | 'deluxe';
  issueNumberBig: string;
  footerTopLine: 'ISSUE' | 'VOL';
  footerDateLine: string;
  issueHeadline: string;
  issueSubhead: string;
  issueLore: string;
  coverFile?: string;
}

export const getPresetCoverUrl = (preset: IssuePreset): string =>
  preset.coverFile ? `${COVERS_R2_BASE_URL}/${preset.coverFile}` : '';

export const ISSUE_PRESETS: IssuePreset[] = [
  {
    id: 'satam-170',
    label: 'Saturday AM #170',
    title: 'Saturday AM #170',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '170',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SUM 25',
    issueHeadline: 'Summer Heat & Titan-Sized Drops',
    issueSubhead: 'Clock Striker Vol. 3 Cover Feature + New Chapters',
    issueLore:
      'A stacked summer edition spotlighting Clock Striker Vol. 3 alongside fresh chapters of Orisha, Apple Black, Titan King, and Saturday Playdate. Includes features on Tony Dawkins and Chicago artist @rottenjeb.',
    coverFile: 'cover_003.jpg'
  },
  {
    id: 'satam-169',
    label: 'Saturday AM #169',
    title: 'Saturday AM #169',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '169',
    footerTopLine: 'ISSUE',
    footerDateLine: 'FEB 25',
    issueHeadline: 'Card Battles & Magical Girls',
    issueSubhead: 'Black History Month Finale • Saturday Wars CCG Cover',
    issueLore:
      'Closing out Black History Month with a Saturday Wars CCG cover preview and new chapters of Clock Striker, Apple Black, Titan King, and Orisha. Features articles on Black characters in pop culture, Nodowdy Abouty, and magical girl manga.',
    coverFile: 'cover_004.jpg'
  },
  {
    id: 'satam-168',
    label: 'Saturday AM #168',
    title: 'Saturday AM #168',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '168',
    footerTopLine: 'ISSUE',
    footerDateLine: 'DEC 24',
    issueHeadline: 'Year-End Banger & New Runs',
    issueSubhead: 'Orisha Debuts Its First Chapter + Apple Black Origins',
    issueLore:
      'Saturday AM closes out 2024 with Orisha kicking off its new run alongside Apple Black, Titan King, and Paradise Down. Also brings Chapter 2 of Apple Black Origins, a Dandadan deep dive, and the inaugural New Nostalgia Awards.',
    coverFile: 'cover_005.jpg'
  },
  {
    id: 'satam-167',
    label: 'Saturday AM #167',
    title: 'Saturday AM #167',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '167',
    footerTopLine: 'ISSUE',
    footerDateLine: 'OCT 24',
    issueHeadline: 'Halloween Treat & New Series',
    issueSubhead: 'Hammer Hiatus Finale + Saturday Playdate Debuts',
    issueLore:
      'A spooky return featuring Hammer’s pre-hiatus finale, a Halloween MMWOG chapter, Titan King, Apple Black, and the all-new Saturday Playdate. Includes spotlights on Gun+Bone and YA author Eden Royce.',
    coverFile: 'cover_006.jpg'
  },
  {
    id: 'satam-166',
    label: 'Saturday AM #166',
    title: 'Saturday AM #166',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '166',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SUM 24',
    issueHeadline: 'Summer of Manga 2024',
    issueSubhead: '6 New Artists • $1,000 Battle Quest Comics Showcase',
    issueLore:
      'Saturday AM’s annual global discovery showcase returns with six original short stories competing for a $1,000 prize sponsored by Battle Quest Comics, plus a new Saturday Playdate short story.',
    coverFile: 'cover_007.jpg'
  },
  {
    id: 'satam-165',
    label: 'Saturday AM #165',
    title: 'Saturday AM #165',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '165',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SPR 24',
    issueHeadline: 'Double Apple Black & Light Novel Debut',
    issueSubhead: 'Apple Black Origins Launches + Stacked Lineup',
    issueLore:
      'Two Apple Black chapters anchor this issue—the debut of the WEL/RED light novel Apple Black Origins and a shocking manga reveal. Rounded out by Clock Striker, MMWOG, Hammer, Titan King, and Soul Beat.',
    coverFile: 'cover_008.jpg'
  },
  {
    id: 'satam-164',
    label: 'Saturday AM #164',
    title: 'Saturday AM #164',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '164',
    footerTopLine: 'ISSUE',
    footerDateLine: 'MAR 24',
    issueHeadline: 'Return of the Titan King',
    issueSubhead: 'Titan King Cover + DBZ Tribute Article',
    issueLore:
      'Titan King commands the cover in its triumphant return alongside new chapters of Clock Striker, Hammer, Soul Beat, and MMWOG, capped off with a special Dragon Ball Z tribute.',
    coverFile: 'cover_009.jpg'
  },
  {
    id: 'satam-163',
    label: 'Saturday AM #163',
    title: 'Saturday AM #163',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '163',
    footerTopLine: 'ISSUE',
    footerDateLine: 'FEB 24',
    issueHeadline: 'Clock Striker Strikes Back',
    issueSubhead: 'Black History Month 2024 Kickoff',
    issueLore:
      'Opening 2024 with a stunning Clock Striker cover by Issaka Galadima, this issue delivers new Hammer and MMWOG plus the return of Titan King and Paradise Down.',
    coverFile: 'cover_010.jpg'
  },
  {
    id: 'satam-162',
    label: 'Saturday AM #162',
    title: 'Saturday AM #162',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '162',
    footerTopLine: 'ISSUE',
    footerDateLine: 'DEC 23',
    issueHeadline: 'Holiday Finale With a Bang',
    issueSubhead: 'Year-End 2023 Issue • JJK Feature',
    issueLore:
      'Closing out 2023 with new MMWOG, Hammer, Soul Beat, Clock Striker, and Apple Black, plus articles on Jujutsu Kaisen and an interview with artist Billy Butcher.',
    coverFile: 'cover_011.jpg'
  },
  {
    id: 'satam-161',
    label: 'Saturday AM #161',
    title: 'Saturday AM #161',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '161',
    footerTopLine: 'ISSUE',
    footerDateLine: 'NOV 23',
    issueHeadline: '10 Years of Diverse Manga',
    issueSubhead: 'Apple Black & Hammer Vol. 4 Celebration',
    issueLore:
      'Celebrating a decade of Saturday AM and the launch of Apple Black Vol. 4 and Hammer Vol. 4 with creator interviews, six flagship manga chapters, and an Attack on Titan finale review.',
    coverFile: 'cover_012.jpg'
  },
  {
    id: 'satam-160',
    label: 'Saturday AM #160',
    title: 'Saturday AM #160',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '160',
    footerTopLine: 'ISSUE',
    footerDateLine: 'OCT 23',
    issueHeadline: 'Post-Summer Return',
    issueSubhead: 'Paradise Down Returns + Soul Beat Vol. 1 Feature',
    issueLore:
      'Saturday AM returns with Soul Beat, Apple Black, Clock Striker, Hammer, MMWOG, and Paradise Down, plus Morganne Walker’s journey bringing Soul Beat to print.',
    coverFile: 'cover_013.jpg'
  },
  {
    id: 'satam-159',
    label: 'Saturday AM #159',
    title: 'Saturday AM #159',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '159',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SUM 23',
    issueHeadline: 'Summer of Manga Finale',
    issueSubhead: '2023 Manga Shorts & Light Novellas',
    issueLore:
      'The 2023 showcase concludes with Mural Jam, Fandoom, Memories: No Reservations, Cutie Wishes, Piledriver, and Cosmic Fire, plus three original light novellas.',
    coverFile: 'cover_014.jpg'
  },
  {
    id: 'satam-158',
    label: 'Saturday AM #158',
    title: 'Saturday AM #158',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '158',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SUM 23',
    issueHeadline: 'Summer of Manga 2023',
    issueSubhead: '9 New Short Stories + First Written Fiction',
    issueLore:
      'Nine rising creators bring horror, space comedy, and shonen alongside Saturday AM’s first written short stories, an exclusive DC Vixen: NYC interview, and cover art by Vee.',
    coverFile: 'cover_015.jpg'
  },
  {
    id: 'satam-157',
    label: 'Saturday AM #157',
    title: 'Saturday AM #157',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '157',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JUN 23',
    issueHeadline: 'Hammer Drops Hard',
    issueSubhead: 'JeyOdin Cover + Flagship Lineup',
    issueLore:
      'Behind a dramatic Hammer cover by JeyOdin, this slam-bang issue packs new chapters of Hammer, Apple Black, MMWOG, and Clock Striker.',
    coverFile: 'cover_016.jpg'
  },
  {
    id: 'satam-156',
    label: 'Saturday AM #156',
    title: 'Saturday AM #156',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '156',
    footerTopLine: 'ISSUE',
    footerDateLine: 'MAY 23',
    issueHeadline: 'Orisha Returns!',
    issueSubhead: 'New Flagship Chapters + Industry Deep Dive',
    issueLore:
      'Orisha roars back alongside fresh installments of MMWOG, Hammer, Apple Black, and Clock Striker, paired with a candid article on whitewashing Black characters in media.',
    coverFile: 'cover_017.jpg'
  },
  {
    id: 'satam-155',
    label: 'Saturday AM #155',
    title: 'Saturday AM #155',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '155',
    footerTopLine: 'ISSUE',
    footerDateLine: 'APR 23',
    issueHeadline: 'New Arcs Begin',
    issueSubhead: 'Apple Black Returns + Orisha Creator Interview',
    issueLore:
      'Whyt Manga returns on cover and story duties as Apple Black rejoins the lineup, alongside new Hammer, MMWOG’s flashback finale, a new Clock Striker arc, and an interview with @zayf_illustrations.',
    coverFile: 'cover_018.jpg'
  },
  {
    id: 'satam-153-154',
    label: 'Saturday AM #153 + 154',
    title: 'Saturday AM #153 + 154',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '154',
    footerTopLine: 'ISSUE',
    footerDateLine: 'DEC 22',
    issueHeadline: 'Double Issue Holiday Special',
    issueSubhead: 'SaturdayCon 2023 News + Extra-Large Clock Striker',
    issueLore:
      'Finishing 2022 with a festive double issue featuring an extra-large Clock Striker chapter, new Hammer and MMWOG, and exclusive news on SaturdayCon 2023.',
    coverFile: 'cover_019.jpg'
  },
  {
    id: 'satam-152',
    label: 'Saturday AM #152',
    title: 'Saturday AM #152',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '152',
    footerTopLine: 'ISSUE',
    footerDateLine: 'OCT 22',
    issueHeadline: 'Fall 2022 Return',
    issueSubhead: 'MMWOG Cover + Claymore Retrospective',
    issueLore:
      'Saturday AM returns for Fall 2022 with MMWOG (with cover by @fongfumaster), Clock Striker, and Metal Souls, plus a Claymore anime retrospective and Morgan Bissant profile.',
    coverFile: 'cover_020.jpg'
  },
  {
    id: 'satam-151',
    label: 'Saturday AM #151',
    title: 'Saturday AM #151',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '151',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SUM 22',
    issueHeadline: 'Summer of Manga 2022',
    issueSubhead: '13 New Short Stories From Around the World',
    issueLore:
      'The 2022 edition packs 13 original short stories from rising artists across Brazil, Vietnam, the USA, and beyond—ready for fans to read and vote on.',
    coverFile: 'cover_021.jpg'
  },
  {
    id: 'satam-150',
    label: 'Saturday AM #150',
    title: 'Saturday AM #150',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '150',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SUM 22',
    issueHeadline: 'Nine Years in the Making',
    issueSubhead: 'Milestone Issue #150 • @koteriink Cover',
    issueLore:
      'A landmark celebration featuring Apple Black, Clock Striker, Hammer, MMWOG, and Bully Eater, backed by a Fanart Friday gallery and an interview with Blizzard artist Airi Pan.',
    coverFile: 'cover_022.jpg'
  },
  {
    id: 'satam-149',
    label: 'Saturday AM #149',
    title: 'Saturday AM #149',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '149',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JUL 22',
    issueHeadline: 'Double Metal Souls',
    issueSubhead: 'Paradise Down Redesign + Flagship Giants',
    issueLore:
      'Two action-packed Metal Souls chapters, a special look at Paradise Down’s redesigned look, and new installments of Apple Black and Clock Striker.',
    coverFile: 'cover_024.jpg'
  },
  {
    id: 'satam-148',
    label: 'Saturday AM #148',
    title: 'Saturday AM #148',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '148',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JUN 22',
    issueHeadline: 'June Ends With a Bang',
    issueSubhead: 'Apple Black Cover + MMWOG Returns',
    issueLore:
      'Whyt Manga brings Apple Black back to the cover alongside the return of MMWOG, plus continuing chapters of Hammer, Metal Souls, and Protect Marry Kill.'
  },
  {
    id: 'satam-147',
    label: 'Saturday AM #147',
    title: 'Saturday AM #147',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '147',
    footerTopLine: 'ISSUE',
    footerDateLine: 'MAY 22',
    issueHeadline: 'Clock Striker Is Back',
    issueSubhead: 'New Art by @gladiskstudio + Fanart Friday',
    issueLore:
      'Shonen’s first Black female lead hero returns in Clock Striker, joined by Hammer, Metal Souls, Protect Marry Kill, and a packed Fanart Friday gallery.'
  },
  {
    id: 'satam-146',
    label: 'Saturday AM #146',
    title: 'Saturday AM #146',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '146',
    footerTopLine: 'ISSUE',
    footerDateLine: 'APR 22',
    issueHeadline: 'Dynamite Trio',
    issueSubhead: 'Hammer, Metal Souls & Protect Marry Kill',
    issueLore:
      'Brand-new installments of Hammer, Metal Souls, and Protect Marry Kill headline this issue, rounded out by an article on Manny Moon Killer.'
  },
  {
    id: 'satam-145',
    label: 'Saturday AM #145',
    title: 'Saturday AM #145',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '145',
    footerTopLine: 'ISSUE',
    footerDateLine: 'MAR 22',
    issueHeadline: 'Frost x Fire Heats Up',
    issueSubhead: 'Kaiju Throwdowns + March Art Madness Recap',
    issueLore:
      'Frost x Fire deepens its supernatural climate mystery while Metal Souls delivers kaiju action. Includes an interview with cosplayer Michael Cerasoli and a March Art Madness retrospective.'
  },
  {
    id: 'satam-144',
    label: 'Saturday AM #144',
    title: 'Saturday AM #144',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '144',
    footerTopLine: 'ISSUE',
    footerDateLine: 'FEB 22',
    issueHeadline: 'Protect, Marry, Kill Debuts',
    issueSubhead: 'Metal Souls & Frost x Fire Continue',
    issueLore:
      'Australian creator @lienpeng_art launches Protect, Marry, Kill straight out of Summer of Manga, alongside Metal Souls, Frost x Fire, and a feature on Demon Slayer Season 2.'
  },
  {
    id: 'satam-143',
    label: 'Saturday AM #143',
    title: 'Saturday AM #143',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '143',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JAN 22',
    issueHeadline: '2022 Mecha & Fantasy Kickoff',
    issueSubhead: 'Metal Souls Cover + Frost x Fire Debuts',
    issueLore:
      'Metal Souls kicks off 2022 on the cover as Saturday AM’s first mecha series, joined by the debut of Frost x Fire, new MMWOG, and two fresh creator interviews.'
  },
  {
    id: 'satam-142',
    label: 'Saturday AM #142',
    title: 'Saturday AM #142',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '142',
    footerTopLine: 'ISSUE',
    footerDateLine: 'DEC 21',
    issueHeadline: 'Closing Out 2021',
    issueSubhead: 'Clock Striker Cover by Issaka Galadima',
    issueLore:
      'Clock Striker takes the cover to close out 2021 alongside MMWOG and Hammer, plus an interview with IOHC Choi and a Demon Slayer anime feature.'
  },
  {
    id: 'satam-141',
    label: 'Saturday AM #141',
    title: 'Saturday AM #141',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '141',
    footerTopLine: 'ISSUE',
    footerDateLine: 'NOV 21',
    issueHeadline: 'Flagship Holiday Drop',
    issueSubhead: 'MMWOG, Hammer & Clock Striker',
    issueLore:
      'All-new chapters of Massively Multiplayer World of Ghosts, Hammer, and Clock Striker keep the momentum roaring through the holiday season.'
  },
  {
    id: 'satam-140',
    label: 'Saturday AM #140',
    title: 'Saturday AM #140',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '140',
    footerTopLine: 'ISSUE',
    footerDateLine: 'OCT 21',
    issueHeadline: 'Back From Summer Break',
    issueSubhead: 'Eleventh Issue of 2021',
    issueLore:
      'Returning after Summer of Manga with fresh chapters of Hammer, Massively Multiplayer World of Ghosts, and Clock Striker.'
  },
  {
    id: 'satam-139',
    label: 'Saturday AM #139',
    title: 'Saturday AM #139',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '139',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SUM 21',
    issueHeadline: 'Summer of Manga 2021 Finale',
    issueSubhead: '5 Finalist Shorts + BOI & Titan King',
    issueLore:
      'The 2021 showcase wraps with Mazuku, Honey Trap, Reach!!, Corsair Blue, and Happily, plus ongoing chapters of BOI and Titan King.'
  },
  {
    id: 'satam-138',
    label: 'Saturday AM #138',
    title: 'Saturday AM #138',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '138',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SUM 21',
    issueHeadline: 'Curses, Crusaders & Crushes',
    issueSubhead: 'Summer of Manga 2021 • Issue 3 of 4',
    issueLore:
      'Four new short stories debut—Devil Tongue, Beh’ha Ed, Morgana’s Protector, and Protect, Marry, Kill—alongside BOI and Titan King.'
  },
  {
    id: 'satam-137',
    label: 'Saturday AM #137',
    title: 'Saturday AM #137',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '137',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SUM 21',
    issueHeadline: 'Beasts, BOIs & Botanicals',
    issueSubhead: 'Summer of Manga 2021 • Issue 2 of 4',
    issueLore:
      'Features debut shorts Broken Watch, Cloventyme, Apocalypse Boy, and Longest Night alongside new chapters of BOI and Titan King.'
  },
  {
    id: 'satam-136',
    label: 'Saturday AM #136',
    title: 'Saturday AM #136',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '136',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SUM 21',
    issueHeadline: 'Magic, Mecha & Madness',
    issueSubhead: 'Summer of Manga 2021 Kickoff',
    issueLore:
      'An oversized Summer of Manga kickoff debuting Metal Souls, Gakaboom, The Otherworldly Travel Agency, Paradise+Lost, and Graveyard, plus BOI and Titan King.'
  },
  {
    id: 'satam-135',
    label: 'Saturday AM #135',
    title: 'Saturday AM #135',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '135',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JUN 21',
    issueHeadline: 'Calm Before the Summer',
    issueSubhead: 'Clock Striker Cover + Toy Galaxy Interview',
    issueLore:
      'Clock Striker headlines the cover alongside MMWOG and Hammer, paired with Anime Motivation features and an interview with Toy Galaxy host Dan Larsen.'
  },
  {
    id: 'satam-134',
    label: 'Saturday AM #134',
    title: 'Saturday AM #134',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '134',
    footerTopLine: 'ISSUE',
    footerDateLine: 'MAY 21',
    issueHeadline: 'High-Stakes Origins',
    issueSubhead: 'Hammer, Clock Striker & Apple Black',
    issueLore:
      'Hammer deals with the fallout of Stud vs. King Elephante, Clock Striker nears the end of its Origins arc, and Apple Black introduces new foes—plus Flick Solitaire and Posse Comitatvs interviews.'
  },
  {
    id: 'satam-133',
    label: 'Saturday AM #133',
    title: 'Saturday AM #133',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '133',
    footerTopLine: 'ISSUE',
    footerDateLine: 'APR 21',
    issueHeadline: 'Nilay vs. Gato',
    issueSubhead: 'MMWOG Cover + Kenny Ruiz Interview',
    issueLore:
      'Oscar Fong’s MMWOG leads the cover as Nilay battles Gato, followed by Hammer’s epilogue, a 2021 anime roundup, and an interview with Spanish manga artist Kenny Ruiz.'
  },
  {
    id: 'satam-132',
    label: 'Saturday AM #132',
    title: 'Saturday AM #132',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '132',
    footerTopLine: 'ISSUE',
    footerDateLine: 'MAR 21',
    issueHeadline: 'Six-Series Powerhouse',
    issueSubhead: 'Crunch Time Cover + Packed Lineup',
    issueLore:
      'Crunch Time takes the cover alongside Soul Beat, MMWOG, Hammer, Apple Black, and Clock Striker, plus interviews with Frédéric Brrémaud, Federico Bertolucci, and @ari_dynamics.'
  },
  {
    id: 'satam-131',
    label: 'Saturday AM #131',
    title: 'Saturday AM #131',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '131',
    footerTopLine: 'ISSUE',
    footerDateLine: 'FEB 21',
    issueHeadline: 'New Look, New Era',
    issueSubhead: 'Six Flagship Series + Redesigned Layout',
    issueLore:
      'Sportinga fresh redesign by Mitch Proctor, this issue packs MMWOG, Apple Black, Crunch Time, Clock Striker, Hammer, and Soul Beat.'
  },
  {
    id: 'satam-130',
    label: 'Saturday AM #130',
    title: 'Saturday AM #130',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '130',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JAN 21',
    issueHeadline: '2021 Launch Issue',
    issueSubhead: 'New Look + Jujutsu Kaisen Feature',
    issueLore:
      'Saturday AM opens 2021 with Apple Black, Crunch Time, Soul Beat, Clock Striker, and Hammer, plus a Lemonade Code spotlight, pixel artist interview, and Jujutsu Kaisen feature.'
  },
  {
    id: 'satam-128-129',
    label: 'Saturday AM #128 + 129',
    title: 'Saturday AM #128 + 129',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '129',
    footerTopLine: 'ISSUE',
    footerDateLine: 'DEC 20',
    issueHeadline: 'Fall Season Double Issue',
    issueSubhead: 'Clock Striker Returns + Dani Chambers Interview',
    issueLore:
      'Closing the Fall season with a double issue featuring Clock Striker, MMWOG, Bully Eater, Boys Land, and Orisha, plus voice actress Dani Chambers and a Tokyo Treats profile.'
  },
  {
    id: 'satam-127',
    label: 'Saturday AM #127',
    title: 'Saturday AM #127',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '127',
    footerTopLine: 'ISSUE',
    footerDateLine: 'NOV 20',
    issueHeadline: 'Daedalus Bonn Cover',
    issueSubhead: 'MMWOG, Paradise Down & Keith Knight Interview',
    issueLore:
      'Features MMWOG on the cover alongside Paradise Down, Bully Eater, Boys Land, and Orisha, plus an interview with Woke creator Keith Knight and a BLM creator roundtable.'
  },
  {
    id: 'satam-126',
    label: 'Saturday AM #126',
    title: 'Saturday AM #126',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '126',
    footerTopLine: 'ISSUE',
    footerDateLine: 'OCT 20',
    issueHeadline: 'Fall Season Kickoff',
    issueSubhead: 'Paradise Down Returns + Collectible News',
    issueLore:
      'Paradise Down leads the Fall kickoff alongside Bully Eater, Boys Land, Orisha, and MMWOG, with a Jabberwocky Toys interview and Famitsu magazine profile.'
  },
  {
    id: 'satam-125',
    label: 'Saturday AM #125',
    title: 'Saturday AM #125',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '125',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SUM 20',
    issueHeadline: 'Summer of Manga 2020 Finale',
    issueSubhead: 'Baba Yaga, Gunhild & Zephyr Debut',
    issueLore:
      'Wraps up Summer of Manga 2020 with three new shorts alongside Hammer, Apple Black, Titan King, Spoon, and BOI, plus Weekly Shonen Sunday and Right Stuf Anime features.'
  },
  {
    id: 'satam-124',
    label: 'Saturday AM #124',
    title: 'Saturday AM #124',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '124',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SUM 20',
    issueHeadline: 'Penultimate Summer Showcase',
    issueSubhead: 'October Legion, A2 & Ghost Informer',
    issueLore:
      'New shorts October Legion, A2, and Ghost Informer join Titan King, Spoon, and BOI, paired with articles on Bleach, Burn the Witch, and anime pin design.'
  },
  {
    id: 'satam-123',
    label: 'Saturday AM #123',
    title: 'Saturday AM #123',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '123',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SUM 20',
    issueHeadline: 'Apple Black Cover Feature',
    issueSubhead: 'Summer of Manga 2020 Continues',
    issueLore:
      'Whyt Manga anchors the cover as Benedict Nick and Chain Breaker debut alongside Apple Black, Hammer, Titan King, Spoon, and BOI.'
  },
  {
    id: 'satam-122',
    label: 'Saturday AM #122',
    title: 'Saturday AM #122',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '122',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SUM 20',
    issueHeadline: 'Titan King Cover & New Pilots',
    issueSubhead: 'Reaper Inc., Boneyard & Dreamstate',
    issueLore:
      'Titan King commands the cover while Reaper Inc., Boneyard, and Dreamstate debut alongside Spoon and BOI, plus My Hero Academia and Scott Pilgrim features.'
  },
  {
    id: 'satam-121',
    label: 'Saturday AM #121',
    title: 'Saturday AM #121',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '121',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SUM 20',
    issueHeadline: 'Blood Stained Snow Debut',
    issueSubhead: 'Summer of Manga 2020 Kickoff',
    issueLore:
      'Genji Otori’s 47-page fantasy Blood Stained Snow leads the cover alongside Apple Black Vol. 3, Hammer, Spoon, Titan King, and BOI, plus a Weekly Shonen Jump history feature.'
  },
  {
    id: 'satam-120',
    label: 'Saturday AM #120',
    title: 'Saturday AM #120',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '120',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JUN 20',
    issueHeadline: 'Spring Season Climax',
    issueSubhead: 'MMWOG, Saigami, Crunch Time, Spoon & Comet Man',
    issueLore:
      'Concludes the Spring 2020 season with story arc climaxes across five exclusive series, plus features on CoroCoro magazine and Assassin’s Creed Valhalla.'
  },
  {
    id: 'satam-119',
    label: 'Saturday AM #119',
    title: 'Saturday AM #119',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '119',
    footerTopLine: 'ISSUE',
    footerDateLine: 'MAY 20',
    issueHeadline: 'Spring Action Continues',
    issueSubhead: 'Negative Legend Interview + 5 Flagship Series',
    issueLore:
      'New chapters of Crunch Time, Saigami, MMWOG, Spoon, and Comet Man paired with a chat with YouTuber Negative Legend and a look at anime going mainstream.'
  },
  {
    id: 'satam-startup-guide',
    label: 'Saturday AM Start Up Guide',
    title: 'Saturday AM Start Up Guide',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '00',
    footerTopLine: 'ISSUE',
    footerDateLine: 'FCBD 20',
    issueHeadline: 'The Essential Starters Guide',
    issueSubhead: 'Character Stats, Powers & App How-To',
    issueLore:
      'Your official Free Comic Book Day introduction to the Saturday AM universe—packed with character bios, heights, weights, powers, and a quick guide to the app.'
  },
  {
    id: 'satam-fcbd-2020',
    label: 'Saturday AM FCBD 2020 Special',
    title: 'Saturday AM FCBD 2020 Special',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: 'FCBD',
    footerTopLine: 'ISSUE',
    footerDateLine: 'MAY 20',
    issueHeadline: 'Saturday Wars Begins',
    issueSubhead: 'Free Comic Book Day 2020 Crossover Special',
    issueLore:
      'Teased for seven years, the first salvo of Saturday Wars arrives alongside a fresh preview of Clock Striker’s new beginning with art by Rashad Milhouse and Issaka Galadima.'
  },
  {
    id: 'satam-118',
    label: 'Saturday AM #118',
    title: 'Saturday AM #118',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '118',
    footerTopLine: 'ISSUE',
    footerDateLine: 'APR 20',
    issueHeadline: 'Spring 2020 Kickoff',
    issueSubhead: 'Saigami, MMWOG, Spoon, Comet Man & Crunch Time',
    issueLore:
      'Kicks off the Spring 2020 season with five exclusive manga series plus interviews with artist Pablo Pereira and YouTuber Red Bard.'
  },
  {
    id: 'satam-117',
    label: 'Saturday AM #117',
    title: 'Saturday AM #117',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '117',
    footerTopLine: 'ISSUE',
    footerDateLine: 'MAR 20',
    issueHeadline: 'Winter 2020 Finale',
    issueSubhead: 'Orisha, Boys Land, Tender Loving Punch & Hammer',
    issueLore:
      'Closes out the Winter 2020 season with four exclusive manga series and interviews with the Codename: Villain creators and Saturday Morning Cartoon Boom.'
  },
  {
    id: 'satam-116',
    label: 'Saturday AM #116',
    title: 'Saturday AM #116',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '116',
    footerTopLine: 'ISSUE',
    footerDateLine: 'FEB 20',
    issueHeadline: 'Winter Season Momentum',
    issueSubhead: 'Orisha, Boys Land, Tender Loving Punch & Hammer',
    issueLore:
      'Continuing the Winter 2020 lineup with four standout diverse series, plus an interview with novelist Scott Meyer and a Wormworld profile.'
  },
  {
    id: 'satam-jeyodin-oneshots-1',
    label: 'JeyOdin One-shots Vol. 1',
    title: 'JeyOdin One-shots Vol. 1',
    spineBrand: 'am',
    bookFormat: 'tankobon',
    issueNumberBig: '01',
    footerTopLine: 'VOL',
    footerDateLine: 'TANK',
    issueHeadline: 'Six Epic Manga Adventures',
    issueSubhead: 'Saturday AM Presents • JeyOdin Collection',
    issueLore:
      'A Saturday TANK graphic novel collecting six complete original short stories from Hammer creator JeyOdin—featuring giant worms, superpowered teens, and gunslinging twins.'
  },
  {
    id: 'satam-115',
    label: 'Saturday AM #115',
    title: 'Saturday AM #115',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '115',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JAN 20',
    issueHeadline: '2020 Opener',
    issueSubhead: 'Hammer Returns + Orisha & Tender Loving Punch',
    issueLore:
      'First issue of 2020 brings Hammer back alongside Orisha, Tender Loving Punch, and Boys Land, plus interviews with Sam Webster and the Chibi Studio dev.'
  },
  {
    id: 'satam-114',
    label: 'Saturday AM #114',
    title: 'Saturday AM #114',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '114',
    footerTopLine: 'ISSUE',
    footerDateLine: 'DEC 19',
    issueHeadline: 'Holiday Spinoff Announcement',
    issueSubhead: 'MMWOG Fight to the Death + Holiday Gallery',
    issueLore:
      'Nilay’s video game adventure turns deadly in MMWOG, joined by Atlas Article, Soul Beat, Boys Land, and Crunch Time. Includes details on the MMWOG: Judgement Joker spinoff, a Pixelloid interview, and a creator holiday gallery.'
  },
  {
    id: 'satam-113',
    label: 'Saturday AM #113',
    title: 'Saturday AM #113',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '113',
    footerTopLine: 'ISSUE',
    footerDateLine: 'NOV 19',
    issueHeadline: 'Atlas Article Returns',
    issueSubhead: 'Bully Eater, Spoon & Shovel Knight Devs',
    issueLore:
      'Summer of Manga breakout Atlas Article joins Bully Eater, Boys Land, Spoon, and Cometman. Features interviews with light novel author Justus R. Stone and Yacht Club Games, plus the Spectrum Noir art contest.'
  },
  {
    id: 'satam-112',
    label: 'Saturday AM #112',
    title: 'Saturday AM #112',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '112',
    footerTopLine: 'ISSUE',
    footerDateLine: 'OCT 19',
    issueHeadline: 'All Treats, No Tricks',
    issueSubhead: 'Apple Black + Halloween Gallery',
    issueLore:
      'Apple Black, Boys Land, and Spoon anchor this Halloween edition alongside a special gallery and short story by Jackie Rinde. Includes interviews with Powerhouse Animation (Seis Manos) and ZD Corp.'
  },
  {
    id: 'satam-111',
    label: 'Saturday AM #111',
    title: 'Saturday AM #111',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '111',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SEP 19',
    issueHeadline: 'Crunch Time & LightBox Expo',
    issueSubhead: 'MMWOG, Boys Land & Spoon',
    issueLore:
      'Crunch Time, MMWOG, Boys Land, and Spoon headline this September issue, paired with a LightBox Expo rundown and interviews with Seii Shiin and the Sparrow’s Roar team.'
  },
  {
    id: 'satam-110',
    label: 'Saturday AM #110',
    title: 'Saturday AM #110',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '110',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SUM 19',
    issueHeadline: 'Summer of Manga 2019 Finale',
    issueSubhead: 'Paradise Down Cover + 3 New Debuts',
    issueLore:
      'The 2019 showcase wraps with debuts The Ringer, Heroes No More, and Food Fight alongside MMWOG, Titan King, and Paradise Down, plus interviews with Get in the Robot and JelloApocalypse.'
  },
  {
    id: 'satam-109',
    label: 'Saturday AM #109',
    title: 'Saturday AM #109',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '109',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SUM 19',
    issueHeadline: 'Summer Showcase Continues',
    issueSubhead: 'Justice vs. Trick & Love Strike Debut',
    issueLore:
      'Hammer, Titan King, and Saigami lead this Summer of Manga installment alongside debut shorts from Greece and the USA, plus interviews with Carles Dalmau and Mother’s Basement.'
  },
  {
    id: 'satam-108',
    label: 'Saturday AM #108',
    title: 'Saturday AM #108',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '108',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SUM 19',
    issueHeadline: 'Dead Ringer, Tantrum & Perspective',
    issueSubhead: 'Hammer, BOI & Cometman',
    issueLore:
      'Three Summer of Manga debuts from the Netherlands and USA join Hammer, BOI, and Cometman, rounded out by interviews with Black Sands Entertainment and Misty Chronexia.'
  },
  {
    id: 'satam-107',
    label: 'Saturday AM #107',
    title: 'Saturday AM #107',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '107',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SUM 19',
    issueHeadline: 'Bully Eater Takes the Cover',
    issueSubhead: 'Raymond Brown’s Fighter-Inspired Manga',
    issueLore:
      'Bully Eater anchors the cover alongside BOI, Spoon, and Summer of Manga shorts Up-Tilt and Armageddon’s Grail, plus interviews with Andy the Illustrator and @makoroart.'
  },
  {
    id: 'satam-106',
    label: 'Saturday AM #106',
    title: 'Saturday AM #106',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '106',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SUM 19',
    issueHeadline: 'Apple Black & Soul Beat Return',
    issueSubhead: '2nd Serving & Myth Casters Debut',
    issueLore:
      'Whyt Manga brings Apple Black roaring back alongside Soul Beat and two Summer of Manga debuts—2nd Serving and Myth Casters by @zayf_illustrations.'
  },
  {
    id: 'satam-105',
    label: 'Saturday AM #105',
    title: 'Saturday AM #105',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '105',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SUM 19',
    issueHeadline: 'Summer of Manga 2019 Kickoff',
    issueSubhead: 'Atlas Article Debuts + Flagship Lineup',
    issueLore:
      'Atlas Article kicks off the 2019 Summer of Manga season alongside MMWOG, Paradise Down, and Spoon, plus interviews with Julbenart and Knight and Beard.'
  },
  {
    id: 'satam-104',
    label: 'Saturday AM #104',
    title: 'Saturday AM #104',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '104',
    footerTopLine: 'ISSUE',
    footerDateLine: 'APR 19',
    issueHeadline: 'Tortuga Force 5 & Titan King',
    issueSubhead: 'Crunch Time, Spoon & Manga School',
    issueLore:
      'Action and comedy collide with Tortuga Force 5, Crunch Time, Titan King, and Spoon, accompanied by an interview with Manga School.'
  },
  {
    id: 'satam-103',
    label: 'Saturday AM #103',
    title: 'Saturday AM #103',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '103',
    footerTopLine: 'ISSUE',
    footerDateLine: 'MAR 19',
    issueHeadline: 'Saigami, Titan King & Cometman',
    issueSubhead: 'JeyOdin Video Tutorial & Disney Interview',
    issueLore:
      'Saigami, Titan King, and Cometman return alongside a JeyOdin video tutorial, Kickstarter spotlight, and an interview with a Disney creator.'
  },
  {
    id: 'satam-102',
    label: 'Saturday AM #102',
    title: 'Saturday AM #102',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '102',
    footerTopLine: 'ISSUE',
    footerDateLine: 'FEB 19',
    issueHeadline: 'Bully Eater & MMWOG',
    issueSubhead: 'Titan King, Spoon & Toy Spotlight',
    issueLore:
      'Fresh chapters of MMWOG, Bully Eater, Titan King, and Spoon paired with an interview featuring the Lonely Subjects toy company.'
  },
  {
    id: 'satam-101',
    label: 'Saturday AM #101',
    title: 'Saturday AM #101',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '101',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JAN 19',
    issueHeadline: 'A New Era Begins',
    issueSubhead: 'New Logo + Tender Loving Punch',
    issueLore:
      'A fresh logo and new manga era kick off with Tender Loving Punch, Saigami, and Soul Beat.'
  },
  {
    id: 'satam-100',
    label: 'Saturday AM #100',
    title: 'Saturday AM #100',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '100',
    footerTopLine: 'ISSUE',
    footerDateLine: 'DEC 18',
    issueHeadline: 'The Centennial Milestone',
    issueSubhead: 'Five Years in the Making • X-Tra Large Issue',
    issueLore:
      'Celebrating 100 issues of diverse manga with Apple Black, MMWOG, Hammer, Saigami, Soul Beat, and an exclusive Clock Striker sneak peek.'
  },
  {
    id: 'satam-99',
    label: 'Saturday AM #99',
    title: 'Saturday AM #99',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '99',
    footerTopLine: 'ISSUE',
    footerDateLine: 'NOV 18',
    issueHeadline: 'Road to 100 Finale',
    issueSubhead: 'Bully Eater Cover + Publishing Guide',
    issueLore:
      'Raymond Brown’s Bully Eater leads the cover alongside Hammer and Paradise Down, plus an insider guide on how to get published and our top 5 movies of 2018.'
  },
  {
    id: 'satam-98',
    label: 'Saturday AM #98',
    title: 'Saturday AM #98',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '98',
    footerTopLine: 'ISSUE',
    footerDateLine: 'NOV 18',
    issueHeadline: 'Stan Lee Tribute & Stan Sakai',
    issueSubhead: 'Spoon, Mutton Chop, Titan King & Tortuga Force 5',
    issueLore:
      'Four standout series lead this Road to 100 issue, capped by a heartfelt Stan Lee tribute and an interview with Usagi Yojimbo creator Stan Sakai.'
  },
  {
    id: 'satam-97',
    label: 'Saturday AM #97',
    title: 'Saturday AM #97',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '97',
    footerTopLine: 'ISSUE',
    footerDateLine: 'OCT 18',
    issueHeadline: 'Cometman Cover Debut',
    issueSubhead: 'Titan King, Soul Beat & Mouse Guard Interview',
    issueLore:
      'Cometman scores its first cover alongside Titan King and Soul Beat, with fall anime rankings and interviews featuring Fred Ramboud and Mouse Guard creator David Petersen.'
  },
  {
    id: 'satam-96',
    label: 'Saturday AM #96',
    title: 'Saturday AM #96',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '96',
    footerTopLine: 'ISSUE',
    footerDateLine: 'OCT 18',
    issueHeadline: 'Saigami Cover Feature',
    issueSubhead: 'Paradise Down & Hammer Continue',
    issueLore:
      'Andrea Voros’s Saigami takes the cover alongside Paradise Down and Hammer, paired with interviews featuring Josh Tierney and Mark Russell.'
  },
  {
    id: 'satam-95',
    label: 'Saturday AM #95',
    title: 'Saturday AM #95',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '95',
    footerTopLine: 'ISSUE',
    footerDateLine: 'OCT 18',
    issueHeadline: 'Road to 100 Finish Line',
    issueSubhead: 'Apple Black, Bully Eater & MMWOG',
    issueLore:
      'Riding a successful Kickstarter campaign, Issue #95 packs Apple Black, Bully Eater, and MMWOG plus reviews of Venom and the DCU App.'
  },
  {
    id: 'satam-94',
    label: 'Saturday AM #94',
    title: 'Saturday AM #94',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '94',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SEP 18',
    issueHeadline: 'Four Flagship Legends',
    issueSubhead: 'Soul Beat, Titan King, Paradise Down & Bully Eater',
    issueLore:
      'A pivotal Road to 100 issue bringing together four core hits alongside a new Kickstarter spotlight featuring Pearl Low’s Tension and an interview with Matthew Gallman.'
  },
  {
    id: 'satam-93',
    label: 'Saturday AM #93',
    title: 'Saturday AM #93',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '93',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SEP 18',
    issueHeadline: 'Tortuga Force 5 Debuts',
    issueSubhead: 'Super Sentai Meets Hip-Hop Style',
    issueLore:
      'Blake Showers launches his turtle-themed super sentai series Tortuga Force 5 alongside Saigami, Hammer, and MMWOG, plus Wizard World Chicago artist interviews.'
  },
  {
    id: 'satam-92',
    label: 'Saturday AM #92',
    title: 'Saturday AM #92',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '92',
    footerTopLine: 'ISSUE',
    footerDateLine: 'AUG 18',
    issueHeadline: 'Hammer & Cometman',
    issueSubhead: 'Road to 100 Continues',
    issueLore:
      'New story arcs unfold in Hammer and Cometman, rounded out by an Instagram profile of @radimudio and a Blake Showers preview interview.'
  },
  {
    id: 'satam-91',
    label: 'Saturday AM #91',
    title: 'Saturday AM #91',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '91',
    footerTopLine: 'ISSUE',
    footerDateLine: 'AUG 18',
    issueHeadline: 'The Road to 100 Begins',
    issueSubhead: 'MMWOG Full Manga Launch + Soul Beat & BOI',
    issueLore:
      'MMWOG returns as a full manga drawn by Oscar Fong alongside Soul Beat, BOI, and Summer of Manga finale entry Voidmen.'
  },
  {
    id: 'satam-90',
    label: 'Saturday AM #90',
    title: 'Saturday AM #90',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '90',
    footerTopLine: 'ISSUE',
    footerDateLine: 'AUG 18',
    issueHeadline: 'Xero: King of Thieves Cover',
    issueSubhead: 'Titan King, Saigami & 2 New Debuts',
    issueLore:
      'Xero: King of Thieves takes the cover alongside Titan King and Saigami, plus Summer of Manga debuts Essense and Tender Loving Punch.'
  },
  {
    id: 'satam-89',
    label: 'Saturday AM #89',
    title: 'Saturday AM #89',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '89',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JUL 18',
    issueHeadline: 'Z Forever Final Run',
    issueSubhead: 'Xero, Hammer & Summer of Manga 2018',
    issueLore:
      'Mark Reid’s Z Forever returns for its final run behind a bold cover, joined by Xero: King of Thieves, Hammer, and debut shorts D.I.D. and Grimmheim.'
  },
  {
    id: 'satam-88',
    label: 'Saturday AM #88',
    title: 'Saturday AM #88',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '88',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JUL 18',
    issueHeadline: 'Summer of Manga 2018 Kickoff',
    issueSubhead: 'New Hammer Arc + Eidolon & The Vow',
    issueLore:
      'Hammer opens a new arc alongside Mutton Chop and Titan King as Summer of Manga kicks off its second year with Eidolon and The Vow.'
  },
  {
    id: 'satam-87',
    label: 'Saturday AM #87',
    title: 'Saturday AM #87',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '87',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JUN 18',
    issueHeadline: 'Hammer Vol. 1 Finale',
    issueSubhead: 'Paradise Down Returns + Cometman',
    issueLore:
      'Hammer wraps its first volume while Paradise Down returns for a multi-issue arc alongside Cometman and an Illo Sketchbooks review.'
  },
  {
    id: 'satam-86',
    label: 'Saturday AM #86',
    title: 'Saturday AM #86',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '86',
    footerTopLine: 'ISSUE',
    footerDateLine: 'MAY 18',
    issueHeadline: 'Soul Beat Cover Feature',
    issueSubhead: 'Hammer, BOI & MCU Ranking',
    issueLore:
      'Morganne Walker puts Dante front and center on the cover alongside Hammer and BOI, plus a 21 Draw review and Saturday AM’s hot-take MCU ranking.'
  },
  {
    id: 'satam-85',
    label: 'Saturday AM #85',
    title: 'Saturday AM #85',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '85',
    footerTopLine: 'ISSUE',
    footerDateLine: 'MAY 18',
    issueHeadline: 'Free Comic Book Day 2018',
    issueSubhead: 'Mutton Chop Cover + Double Hammer',
    issueLore:
      'Mutton Chop takes the cover in a sheep-vs-monkey showdown alongside Titan King, Bully Eater, and two full chapters of Hammer.'
  },
  {
    id: 'satam-84',
    label: 'Saturday AM #84',
    title: 'Saturday AM #84',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '84',
    footerTopLine: 'ISSUE',
    footerDateLine: 'APR 18',
    issueHeadline: 'Titan King Cover & Double Hammer',
    issueSubhead: 'Paradise Down + March Art Madness Final Four',
    issueLore:
      'Tony Dawkins’s Titan King anchors the cover alongside Paradise Down and two full-color Hammer chapters, plus a DBZ My Fave feature and Final Four recap.'
  },
  {
    id: 'satam-83',
    label: 'Saturday AM #83',
    title: 'Saturday AM #83',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '83',
    footerTopLine: 'ISSUE',
    footerDateLine: 'MAR 18',
    issueHeadline: 'The Bully Eater Returns',
    issueSubhead: 'Titan King & 2 Remastered Hammer Chapters',
    issueLore:
      'Founding series Bully Eater wraps its second volume alongside Titan King and two remastered Hammer chapters, plus March Art Madness highlights.'
  },
  {
    id: 'satam-82',
    label: 'Saturday AM #82',
    title: 'Saturday AM #82',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '82',
    footerTopLine: 'ISSUE',
    footerDateLine: 'FEB 18',
    issueHeadline: 'Hammer Joins Saturday AM',
    issueSubhead: 'Mutton Chop, Spoon & One Piece Feature',
    issueLore:
      'JeyOdin’s Hammer officially joins the lineup in a remastered presentation alongside Mutton Chop and Spoon, plus a My Fave tribute to One Piece.'
  },
  {
    id: 'satam-81',
    label: 'Saturday AM #81',
    title: 'Saturday AM #81',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '81',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JAN 18',
    issueHeadline: 'Countdown to 100 Kickoff',
    issueSubhead: 'Crunch Time, BOI, Cometman & Saigami',
    issueLore:
      'Kicks off 2018 with a refreshed design, four exclusive manga series, a Philippa Borman interview, and a Black Panther movie review.'
  },
  {
    id: 'satam-80',
    label: 'Saturday AM #80',
    title: 'Saturday AM #80',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '80',
    footerTopLine: 'ISSUE',
    footerDateLine: 'DEC 17',
    issueHeadline: 'Clock Striker & Soul Beat',
    issueSubhead: 'Paradise Down, Titan King & Plume Interview',
    issueLore:
      'Clock Striker, Soul Beat, Paradise Down, and Titan King deliver non-stop action, paired with an interview with Plume creator K. Lynne Smith.'
  },
  {
    id: 'satam-79',
    label: 'Saturday AM #79',
    title: 'Saturday AM #79',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '79',
    footerTopLine: 'ISSUE',
    footerDateLine: 'NOV 17',
    issueHeadline: 'Titan King, Paradise Down & Apple Black',
    issueSubhead: 'Devilman: Crybaby Review + Vanessa Flores',
    issueLore:
      'Three fan-favorite series return alongside thoughts on Devilman: Crybaby and an interview with Vanessa Flores.'
  },
  {
    id: 'satam-78',
    label: 'Saturday AM #78',
    title: 'Saturday AM #78',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '78',
    footerTopLine: 'ISSUE',
    footerDateLine: 'OCT 17',
    issueHeadline: 'Dragontooth by JeyOdin',
    issueSubhead: 'Paradise Down, Titan King & Apple Black',
    issueLore:
      'Features JeyOdin’s Dragontooth alongside Paradise Down, Titan King, and Apple Black, plus the Saigami Vol. 2 fan art contest winners.'
  },
  {
    id: 'satam-77',
    label: 'Saturday AM #77',
    title: 'Saturday AM #77',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '77',
    footerTopLine: 'ISSUE',
    footerDateLine: 'OCT 17',
    issueHeadline: 'Saturday PM Sneak Peek',
    issueSubhead: 'Titan King, Paradise Down & Saigami',
    issueLore:
      'New chapters of Titan King, Paradise Down, and Saigami accompanied by an early sneak peek at sister magazine Saturday PM.'
  },
  {
    id: 'satam-76',
    label: 'Saturday AM #76',
    title: 'Saturday AM #76',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '76',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SEP 17',
    issueHeadline: 'MMWOG Light Novel Chapter 2',
    issueSubhead: 'Clock Striker & Soul Beat Continue',
    issueLore:
      'Continues the trailblazing runs of Clock Striker and Soul Beat alongside Chapter 2 of Saturday AM’s first serialized light novel, MMWOG.'
  },
  {
    id: 'satam-75',
    label: 'Saturday AM #75',
    title: 'Saturday AM #75',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '75',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SEP 17',
    issueHeadline: 'Crunchyroll Expo Mega-Issue',
    issueSubhead: 'Apple Black, BOI, Bully Eater & Spoon',
    issueLore:
      'Released during Saturday AM’s first Crunchyroll Expo appearance, this mega-issue features four flagship series and an interview with French artist Creon.'
  },
  {
    id: 'satam-74',
    label: 'Saturday AM #74',
    title: 'Saturday AM #74',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '74',
    footerTopLine: 'ISSUE',
    footerDateLine: 'AUG 17',
    issueHeadline: 'Global Roster Showcase',
    issueSubhead: 'Saigami, BOI, Cometman & Shonen Champion Tora',
    issueLore:
      'Features Saigami, Better Off Ignorant, Cometman, and Spain’s Shonen Champion Tora, rounded out by an interview with Instagram discovery @papayaparty.'
  },
  {
    id: 'satam-73',
    label: 'Saturday AM #73',
    title: 'Saturday AM #73',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '73',
    footerTopLine: 'ISSUE',
    footerDateLine: 'AUG 17',
    issueHeadline: 'Soundbites Debuts',
    issueSubhead: 'Paradise Down, Hollowman, Spoon & Crunch Time',
    issueLore:
      'New chapters of Paradise Down, Hollowman, Spoon, and Crunch Time join an interview with @mikhairon and the debut of Soundbites tackling Netflix’s Death Note.'
  },
  {
    id: 'satam-72',
    label: 'Saturday AM #72',
    title: 'Saturday AM #72',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '72',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JUL 17',
    issueHeadline: 'Summer of Manga 2017 Finale',
    issueSubhead: 'Apple Black, Bully Eater & Paradise Down',
    issueLore:
      'The final 2017 Summer of Manga entry debuts with Cathy Hubbard’s The Watchman alongside Apple Black, Bully Eater, Paradise Down, and a chat with Hitomi Abiko.'
  },
  {
    id: 'satam-71',
    label: 'Saturday AM #71',
    title: 'Saturday AM #71',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '71',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JUL 17',
    issueHeadline: 'MMWOG Light Novel Begins',
    issueSubhead: 'Kasai & Mara the Martian Debut',
    issueLore:
      'Launches the MMWOG light novel experiment with art by Oscar Fong alongside Paradise Down, Spoon, BOI, Soul Beat, Saigami, and two new Summer of Manga shorts.'
  },
  {
    id: 'satam-70',
    label: 'Saturday AM #70',
    title: 'Saturday AM #70',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '70',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JUN 17',
    issueHeadline: 'Titan King Battle Finale',
    issueSubhead: 'Shonen Champion Tora, Soul Beat & Z Forever',
    issueLore:
      'Titan King wraps its giant monster showdown while Z Forever reaches its conclusion, joined by Shonen Champion Tora, Soul Beat, and the pilot Bright Eyes.'
  },
  {
    id: 'satam-69',
    label: 'Saturday AM #69',
    title: 'Saturday AM #69',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '69',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JUN 17',
    issueHeadline: 'Summer of Manga Continues',
    issueSubhead: 'Crunch Time, Matchmaker U, Hollowman & Cometman',
    issueLore:
      'Action, romance, and urban thrills collide with Crunch Time, Matchmaker U, Hollowman, Cometman, and Titan King, plus artist profiles from Sweden and Japan.'
  },
  {
    id: 'satam-68',
    label: 'Saturday AM #68',
    title: 'Saturday AM #68',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '68',
    footerTopLine: 'ISSUE',
    footerDateLine: 'MAY 17',
    issueHeadline: 'Mutton Chop Takes the Cover',
    issueSubhead: 'Enter: Hero, Bully Eater & Titan King',
    issueLore:
      'Mutton Chop headlines the cover alongside Summer of Manga entry Enter: Hero, Bully Eater, Shonen Champion Tora, and Titan King.'
  },
  {
    id: 'satam-67',
    label: 'Saturday AM #67',
    title: 'Saturday AM #67',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '67',
    footerTopLine: 'ISSUE',
    footerDateLine: 'MAY 17',
    issueHeadline: 'Titan King Joins the Lineup',
    issueSubhead: 'Saigami, BOI & Spoon',
    issueLore:
      'Titan King debuts as part of Summer of Manga 2017 alongside Saigami, Better Off Ignorant, Spoon, and a fresh Instagram artist discovery.'
  },
  {
    id: 'satam-66',
    label: 'Saturday AM #66',
    title: 'Saturday AM #66',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '66',
    footerTopLine: 'ISSUE',
    footerDateLine: 'MAY 17',
    issueHeadline: 'Summer of Manga 2017 Kickoff',
    issueSubhead: 'Soul Beat Launches + March Art Madness Finale',
    issueLore:
      'Kicks off Summer of Manga 2017 with a stacked lineup—Soul Beat, Saigami, Paradise Down, and Clock Striker—plus a recap of the March Art Madness finals.'
  },
  {
    id: 'satam-65',
    label: 'Saturday AM #65',
    title: 'Saturday AM #65',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '65',
    footerTopLine: 'ISSUE',
    footerDateLine: 'MAY 17',
    issueHeadline: 'Free Comic Book Day 2017',
    issueSubhead: 'Apple Black, Bully Eater, Paradise Down & Spoon',
    issueLore:
      'Celebrate Free Comic Book Day 2017 with four fan-favorite series: Apple Black, Bully Eater, Paradise Down, and Spoon.'
  },
  {
    id: 'satam-64',
    label: 'Saturday AM #64',
    title: 'Saturday AM #64',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '64',
    footerTopLine: 'ISSUE',
    footerDateLine: 'MAR 17',
    issueHeadline: 'March Art Madness Elite 8',
    issueSubhead: 'Shonen Champion Tora, BOI, Cometman & Paradise Down',
    issueLore:
      'Highlights the Elite 8 of the global 64-artist March Art Madness tournament alongside new chapters of Shonen Champion Tora, BOI, Cometman, and Paradise Down.'
  },
  {
    id: 'satam-63',
    label: 'Saturday AM #63',
    title: 'Saturday AM #63',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '63',
    footerTopLine: 'ISSUE',
    footerDateLine: 'MAR 17',
    issueHeadline: 'Ghouls Corp & Spoon',
    issueSubhead: 'Paradise Down, Shonen Champion Tora & Fillbach Bros',
    issueLore:
      'Features Jeff Duvall’s Ghouls Corp alongside Paradise Down, Shonen Champion Tora, a full chapter of Spoon, and an interview with the Fillbach Brothers.'
  },
  {
    id: 'satam-62',
    label: 'Saturday AM #62',
    title: 'Saturday AM #62',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '62',
    footerTopLine: 'ISSUE',
    footerDateLine: 'FEB 17',
    issueHeadline: 'Flagship Four & Saturday PM Peek',
    issueSubhead: 'Clock Striker, Bully Eater, BOI & Apple Black',
    issueLore:
      'Four standout series anchor Issue #62, joined by an interview with Juliana Jewels Smith and an early sneak peek at Saturday PM entries.'
  },
  {
    id: 'satam-61',
    label: 'Saturday AM #61',
    title: 'Saturday AM #61',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '61',
    footerTopLine: 'ISSUE',
    footerDateLine: 'FEB 17',
    issueHeadline: 'Valentine’s Day Special',
    issueSubhead: 'Saigami, Clock Striker & Rhythm Royale',
    issueLore:
      'This Valentine’s issue pairs Saigami, Clock Striker, Neo World Zodiac, and Cometman with the debut short Rhythm Royale and interviews with Shauna Grant and Mike Garley.'
  },
  {
    id: 'satam-60',
    label: 'Saturday AM #60',
    title: 'Saturday AM #60',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '60',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JAN 17',
    issueHeadline: 'The Strayed & Matchmaker U',
    issueSubhead: 'Apple Black, Clock Striker & MSA',
    issueLore:
      'Two new manga concepts—The Strayed and Matchmaker U—debut alongside Apple Black, Clock Striker, Monster Society of America, Neo World Zodiac, and BOI.'
  },
  {
    id: 'satam-59',
    label: 'Saturday AM #59',
    title: 'Saturday AM #59',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '59',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JAN 17',
    issueHeadline: 'Stacked Six-Series Lineup',
    issueSubhead: 'Paradise Down, Apple Black, Spoon & Clock Striker',
    issueLore:
      'Behind a cover by Jaime Molina and Leonardo Massip, Issue #59 delivers Paradise Down, Apple Black, Spoon, Monster Blue, Crunch Time, and Clock Striker.'
  },
  {
    id: 'satam-58',
    label: 'Saturday AM #58',
    title: 'Saturday AM #58',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '58',
    footerTopLine: 'ISSUE',
    footerDateLine: 'DEC 16',
    issueHeadline: 'J-Novel Club Interview',
    issueSubhead: 'Saigami, Bully Eater, BOI & Monster Blue',
    issueLore:
      'Saigami, Bully Eater, BOI, Monster Blue, Storybook, and Cometman headline this issue, capped off by an interview with J-Novel Club founder Samuel Pinansky.'
  },
  {
    id: 'satam-57',
    label: 'Saturday AM #57',
    title: 'Saturday AM #57',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '57',
    footerTopLine: 'ISSUE',
    footerDateLine: 'DEC 16',
    issueHeadline: 'Bully Eater Cover & Spoon Debut',
    issueSubhead: 'Clock Striker, MSA & Remedium+',
    issueLore:
      'Raymond Brown puts Bully Eater on the cover as David Yoon’s Spoon makes its debut alongside Clock Striker, Monster Society of America, Monster Blue, and Remedium+.'
  },
  {
    id: 'satam-56',
    label: 'Saturday AM #56',
    title: 'Saturday AM #56',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '56',
    footerTopLine: 'ISSUE',
    footerDateLine: 'NOV 16',
    issueHeadline: 'Oscar Fong Cover Feature',
    issueSubhead: 'Clock Striker, Neo World Zodiac & Halloween Gallery',
    issueLore:
      'Showcases the upcoming Saturday AM roster on the cover alongside Clock Striker, Neo World Zodiac, Remedium+, Monster Blue, and dual Saigami & Halloween galleries.'
  },
  {
    id: 'satam-55',
    label: 'Saturday AM #55',
    title: 'Saturday AM #55',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '55',
    footerTopLine: 'ISSUE',
    footerDateLine: 'NOV 16',
    issueHeadline: 'Clock Striker Arc Begins',
    issueSubhead: 'Islanders & Better Off Ignorant Debut',
    issueLore:
      'Clock Striker launches a graphic-novel-sized story arc alongside a special chapter of Islanders and the debut of Better Off Ignorant.'
  },
  {
    id: 'satam-54',
    label: 'Saturday AM #54',
    title: 'Saturday AM #54',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '54',
    footerTopLine: 'ISSUE',
    footerDateLine: 'OCT 16',
    issueHeadline: 'Who Is El Toro?',
    issueSubhead: 'Bully Eater & Monster Society of America',
    issueLore:
      'Behind a cover by Dervins Moise, Issue #54 spotlights Test Flight winner El Toro alongside new chapters of Bully Eater and Monster Society of America.'
  },
  {
    id: 'satam-53',
    label: 'Saturday AM #53',
    title: 'Saturday AM #53',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '53',
    footerTopLine: 'ISSUE',
    footerDateLine: 'OCT 16',
    issueHeadline: 'Saigami Initiation Arc',
    issueSubhead: 'Neo World Zodiac & Bully Eater Return',
    issueLore:
      'Saigami takes the cover as the Initiation arc escalates, joined by Zabrine Bonoan’s Neo World Zodiac and the return of Bully Eater.'
  },
  {
    id: 'satam-52',
    label: 'Saturday AM #52',
    title: 'Saturday AM #52',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '52',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SEP 16',
    issueHeadline: 'Tetrina Cover Feature',
    issueSubhead: 'Paradise Down, Apple Black & Cosplay',
    issueLore:
      'Miles O’Brien delivers the cover and a new chapter of Tetrina alongside Paradise Down, Apple Black (with cosplay feature), and a Sparkler Monthly interview.'
  },
  {
    id: 'satam-51',
    label: 'Saturday AM #51',
    title: 'Saturday AM #51',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '51',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SEP 16',
    issueHeadline: 'All-Pilot Manga Issue',
    issueSubhead: 'Neo World Zodiac, Paradise Down & Tetrina Debut',
    issueLore:
      'The first issue built exclusively from the Pilot Manga community, featuring Neo World Zodiac on the cover, Paradise Down, and the debut of Tetrina.'
  },
  {
    id: 'satam-50',
    label: 'Saturday AM #50',
    title: 'Saturday AM #50',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '50',
    footerTopLine: 'ISSUE',
    footerDateLine: 'AUG 16',
    issueHeadline: '2nd Anniversary Mega-Issue',
    issueSubhead: 'Issue #50 • Returning Hits & New Debuts',
    issueLore:
      'Celebrating two years of diverse manga with Apple Black, Bully Eater, Saigami, MSA, Islanders, Paradise Down, the return of Clock Striker, and the debut of Neo World Zodiac.'
  },
  {
    id: 'satam-49',
    label: 'Saturday AM #49',
    title: 'Saturday AM #49',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '49',
    footerTopLine: 'ISSUE',
    footerDateLine: 'AUG 16',
    issueHeadline: 'Test Flight Finalists',
    issueSubhead: 'Islanders, MSA & New Series Candidates',
    issueLore:
      'An oversized issue featuring Islanders and Monster Society of America alongside finalists Monkey Way, El Toro, Animal Instinct, and Astronite.'
  },
  {
    id: 'satam-48',
    label: 'Saturday AM #48',
    title: 'Saturday AM #48',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '48',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JUL 16',
    issueHeadline: 'Paradise Down Joins the Ranks',
    issueSubhead: 'Saigami & Saturday PLUS #18',
    issueLore:
      'Jaime Molina’s Paradise Down debuts as the first new series of 2016 alongside Saigami’s Initiation arc and Saturday PLUS #18.'
  },
  {
    id: 'satam-47',
    label: 'Saturday AM #47',
    title: 'Saturday AM #47',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '47',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JUN 16',
    issueHeadline: 'Full-Color Bully Eater',
    issueSubhead: 'Apple Black Battle Finale + Interviews',
    issueLore:
      'Bully Eater returns with full-color pages while Sano wraps up an intense Apple Black battle, rounded out by interviews with Kyle Toorie and Paraporo.'
  },
  {
    id: 'satam-46',
    label: 'Saturday AM #46',
    title: 'Saturday AM #46',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '46',
    footerTopLine: 'ISSUE',
    footerDateLine: 'MAY 16',
    issueHeadline: 'No to Heaven Cover Feature',
    issueSubhead: 'Saigami, Islanders & Keith Knight Interview',
    issueLore:
      'William Brodie’s No to Heaven takes the cover alongside Saigami and Islanders, paired with an interview featuring cartoonist Keith Knight.'
  },
  {
    id: 'satam-45',
    label: 'Saturday AM #45',
    title: 'Saturday AM #45',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '45',
    footerTopLine: 'ISSUE',
    footerDateLine: 'APR 16',
    issueHeadline: 'Sano Takes the Cover',
    issueSubhead: 'Apple Black, Islanders, MSA & Saturday PLUS #17',
    issueLore:
      'Sano commands the cover alongside new Apple Black, Islanders, and Monster Society of America, plus an Elise Kova interview and Saturday PLUS #17.'
  },
  {
    id: 'satam-44',
    label: 'Saturday AM #44',
    title: 'Saturday AM #44',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '44',
    footerTopLine: 'ISSUE',
    footerDateLine: 'MAR 16',
    issueHeadline: 'Saigami & Creator Spotlights',
    issueSubhead: 'Plasq & Sparkler Monthly Interviews',
    issueLore:
      'Features a new installment of Saigami, interviews with Plasq and Sparkler Monthly, and early sneak peeks at Neo World Zodiac and Paradise Down.'
  },
  {
    id: 'satam-43',
    label: 'Saturday AM #43',
    title: 'Saturday AM #43',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '43',
    footerTopLine: 'ISSUE',
    footerDateLine: 'FEB 16',
    issueHeadline: 'Islanders & No to Heaven',
    issueSubhead: 'Justin George & Duorn Interview',
    issueLore:
      'Leonardo Massip’s Islanders and William Brodie’s No to Heaven lead Issue #43 alongside an Instagram spotlight on Justin George and a Duorn interview.'
  },
  {
    id: 'satam-42',
    label: 'Saturday AM #42',
    title: 'Saturday AM #42',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '42',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JAN 16',
    issueHeadline: 'Bully Eater & MSA',
    issueSubhead: 'Saturday PLUS #16 Included',
    issueLore:
      'Bully Eater and Monster Society of America headline alongside an interview with Palle Schmidt and three original comics in Saturday PLUS #16.'
  },
  {
    id: 'satam-41',
    label: 'Saturday AM #41',
    title: 'Saturday AM #41',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '41',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JAN 16',
    issueHeadline: '2016 Kickoff: Road to #50',
    issueSubhead: 'Full-Color Islanders, No to Heaven & Saigami',
    issueLore:
      'Opening 2016 with a colorful Saigami cover, full-color Islanders, No to Heaven, and interviews with Jade Sarson and Jesse Labbe.'
  },
  {
    id: 'satam-40',
    label: 'Saturday AM #40',
    title: 'Saturday AM #40',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '40',
    footerTopLine: 'ISSUE',
    footerDateLine: 'DEC 15',
    issueHeadline: 'Sano’s New Status Quo',
    issueSubhead: 'Apple Black, No to Heaven & Saigami',
    issueLore:
      'Apple Black delivers a pivotal chapter with two full-color pages alongside No to Heaven, Saigami, and a preview of God Arms.'
  },
  {
    id: 'satam-39',
    label: 'Saturday AM #39',
    title: 'Saturday AM #39',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '39',
    footerTopLine: 'ISSUE',
    footerDateLine: 'DEC 15',
    issueHeadline: 'MSA Returns + Bully Eater Ch. 0',
    issueSubhead: 'Islanders & Saturday PLUS #15',
    issueLore:
      'Monster Society of America returns alongside Islanders, a Bully Eater Chapter 0 preview, an Exceed card game interview, and Saturday PLUS #15.'
  },
  {
    id: 'satam-38',
    label: 'Saturday AM #38',
    title: 'Saturday AM #38',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '38',
    footerTopLine: 'ISSUE',
    footerDateLine: 'NOV 15',
    issueHeadline: 'Saigami’s Ayumi Cover',
    issueSubhead: 'Islanders & Saturday PLUS #14',
    issueLore:
      'Ayumi leads the cover as Saigami’s Initiation heats up, joined by the Rhythm and Bruise arc in Islanders and Saturday PLUS #14.'
  },
  {
    id: 'satam-37',
    label: 'Saturday AM #37',
    title: 'Saturday AM #37',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '37',
    footerTopLine: 'ISSUE',
    footerDateLine: 'NOV 15',
    issueHeadline: 'The March to Issue #50',
    issueSubhead: 'Spoon, Saigami, Z Forever & No to Heaven',
    issueLore:
      'Kicks off the march toward Issue #50 featuring established favorites Spoon, Saigami, Z Forever, and No to Heaven.'
  },
  {
    id: 'satam-36',
    label: 'Saturday AM #36',
    title: 'Saturday AM #36',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '36',
    footerTopLine: 'ISSUE',
    footerDateLine: 'OCT 15',
    issueHeadline: 'Islanders & No to Heaven Return',
    issueSubhead: 'Blue Water & Saturday PLUS #13',
    issueLore:
      'Islanders and No to Heaven return alongside Pilot Manga finalist Blue Water and Saturday PLUS #13 featuring the debut of Better Off Ignorant.'
  },
  {
    id: 'satam-35',
    label: 'Saturday AM #35',
    title: 'Saturday AM #35',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '35',
    footerTopLine: 'ISSUE',
    footerDateLine: 'OCT 15',
    issueHeadline: 'No to Heaven Debuts',
    issueSubhead: '41-Page Horror Premiere + Saigami',
    issueLore:
      'Saturday AM’s first horror manga debuts with an extra-long 41-page chapter alongside Saigami, new TANK insights, and the debut of Laws and Blind Expansion.'
  },
  {
    id: 'satam-34',
    label: 'Saturday AM #34',
    title: 'Saturday AM #34',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '34',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SEP 15',
    issueHeadline: 'Clock Striker Finale & MSA Debut',
    issueSubhead: 'Cast Wraps Her First Adventure',
    issueLore:
      'Clock Striker concludes its debut short story just as Monster Society of America joins the diverse Saturday AM universe.'
  },
  {
    id: 'satam-33',
    label: 'Saturday AM #33',
    title: 'Saturday AM #33',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '33',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SEP 15',
    issueHeadline: 'Saigami, Clock Striker & Apple Black',
    issueSubhead: 'Andrea Voros Cover & Interview',
    issueLore:
      'Saigami takes the cover alongside a creator interview exploring The Initiation arc, joined by Clock Striker and a shocking Apple Black cliffhanger.'
  },
  {
    id: 'satam-32',
    label: 'Saturday AM #32',
    title: 'Saturday AM #32',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '32',
    footerTopLine: 'ISSUE',
    footerDateLine: 'AUG 15',
    issueHeadline: 'Clock Striker Joins Flagship',
    issueSubhead: 'Islanders & Saturday PLUS #9',
    issueLore:
      'Fall kicks off as Cast, the Clock Striker, joins Saturday AM alongside Islanders and three new pilots inside Saturday PLUS #9.'
  },
  {
    id: 'satam-31',
    label: 'Saturday AM #31',
    title: 'Saturday AM #31',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '31',
    footerTopLine: 'ISSUE',
    footerDateLine: 'AUG 15',
    issueHeadline: 'Saigami, Islanders & PLUS #8',
    issueSubhead: 'Cthulu Hernandez Interview',
    issueLore:
      'New chapters of Saigami and Islanders accompanied by a Cthulu Hernandez interview and Saturday PLUS #8.'
  },
  {
    id: 'satam-30',
    label: 'Saturday AM #30',
    title: 'Saturday AM #30',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '30',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JUL 15',
    issueHeadline: 'Classic Duo',
    issueSubhead: 'Apple Black & Bully Eater',
    issueLore:
      'A classic early issue featuring flagship favorites Apple Black, Bully Eater, and more.'
  },
  {
    id: 'satam-28',
    label: 'Saturday AM #28',
    title: 'Saturday AM #28',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '28',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JUN 15',
    issueHeadline: 'Bully Eater & Chained Black',
    issueSubhead: 'Classic Summer 2015 Issue',
    issueLore:
      'Includes Bully Eater alongside the short-lived Chained Black and more diverse manga.'
  },
  {
    id: 'satam-27',
    label: 'Saturday AM #27',
    title: 'Saturday AM #27',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '27',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JUN 15',
    issueHeadline: 'Islanders & Saigami',
    issueSubhead: 'Summer 2015 Exclusive Previews',
    issueLore:
      'Islanders and Saigami return with new revelations alongside summer previews of Clock Striker, MSA, and Remedium+.'
  },
  {
    id: 'satam-26',
    label: 'Saturday AM #26',
    title: 'Saturday AM #26',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '26',
    footerTopLine: 'ISSUE',
    footerDateLine: 'MAY 15',
    issueHeadline: 'Remedium+ Preview',
    issueSubhead: 'Apple Black & Bully Eater',
    issueLore:
      'Features a preview of Remedium+ alongside nearly ten pages of Apple Black and a fresh installment of Bully Eater.'
  },
  {
    id: 'satam-25',
    label: 'Saturday AM #25',
    title: 'Saturday AM #25',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '25',
    footerTopLine: 'ISSUE',
    footerDateLine: 'MAY 15',
    issueHeadline: 'Apple Black & Saigami',
    issueSubhead: 'First Glimpse of MSA',
    issueLore:
      'All-new Apple Black and Saigami paired with an early Summer of Manga glimpse at Monster Society of America.'
  },
  {
    id: 'satam-24',
    label: 'Saturday AM #24',
    title: 'Saturday AM #24',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '24',
    footerTopLine: 'ISSUE',
    footerDateLine: 'APR 15',
    issueHeadline: 'First Glimpse of Clock Striker',
    issueSubhead: 'Apple Black & Saigami',
    issueLore:
      'All-new Apple Black and Saigami accompanied by the very first tease of Clock Striker.'
  },
  {
    id: 'satam-23',
    label: 'Saturday AM #23',
    title: 'Saturday AM #23',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '23',
    footerTopLine: 'ISSUE',
    footerDateLine: 'MAR 15',
    issueHeadline: 'Apple Black & Bully Eater',
    issueSubhead: 'Year Two Momentum',
    issueLore:
      'All-new chapters of founding series Apple Black and Bully Eater.'
  },
  {
    id: 'satam-22',
    label: 'Saturday AM #22',
    title: 'Saturday AM #22',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '22',
    footerTopLine: 'ISSUE',
    footerDateLine: 'FEB 15',
    issueHeadline: 'Sonny Liew Interview',
    issueSubhead: 'Saigami, Remedium+ & Apple Black',
    issueLore:
      'Features Saigami, Test Flight winner Remedium+, Apple Black, and an interview with comic artist and advocate Sonny Liew.'
  },
  {
    id: 'satam-21',
    label: 'Saturday AM #21',
    title: 'Saturday AM #21',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '21',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JAN 15',
    issueHeadline: 'Year Two Kickoff',
    issueSubhead: 'Apple Black & Saigami Return',
    issueLore:
      'Opening Saturday AM’s second year with Apple Black, Saigami, and an interview with Webcomic Underdogs.'
  },
  {
    id: 'satam-20',
    label: 'Saturday AM #20',
    title: 'Saturday AM #20',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '20',
    footerTopLine: 'ISSUE',
    footerDateLine: 'DEC 14',
    issueHeadline: 'Year One Finale',
    issueSubhead: 'Apple Black First Arc Conclusion',
    issueLore:
      'Closing out Saturday AM’s first year with the conclusion of Apple Black’s first arc alongside Saigami and Bully Eater.'
  },
  {
    id: 'satam-19',
    label: 'Saturday AM #19',
    title: 'Saturday AM #19',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '19',
    footerTopLine: 'ISSUE',
    footerDateLine: 'NOV 14',
    issueHeadline: 'Early Classic Trio',
    issueSubhead: 'Apple Black, Bully Eater & Saigami',
    issueLore:
      'Flagship favorites Apple Black, Bully Eater, and Saigami plus an interview with cosplay photographer Roberto Blake.'
  },
  {
    id: 'satam-18',
    label: 'Saturday AM #18',
    title: 'Saturday AM #18',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '18',
    footerTopLine: 'ISSUE',
    footerDateLine: 'OCT 14',
    issueHeadline: 'Apple Black & Saigami',
    issueSubhead: 'Classic Year One Issue',
    issueLore:
      'Early chapters of Apple Black, Saigami, and more from Saturday AM’s inaugural year.'
  },
  {
    id: 'satam-17',
    label: 'Saturday AM #17',
    title: 'Saturday AM #17',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '17',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SEP 14',
    issueHeadline: 'Animale, MMWOG & Bully Eater',
    issueSubhead: 'Early Classics',
    issueLore:
      'Early chapters of Animale, MMWOG, and Bully Eater.'
  },
  {
    id: 'satam-16',
    label: 'Saturday AM #16',
    title: 'Saturday AM #16',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '16',
    footerTopLine: 'ISSUE',
    footerDateLine: 'AUG 14',
    issueHeadline: 'Saigami & Apple Black',
    issueSubhead: 'Classic Year One Issue',
    issueLore:
      'Early chapters of Saigami, Apple Black, and more.'
  },
  {
    id: 'satam-15',
    label: 'Saturday AM #15',
    title: 'Saturday AM #15',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '15',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JUL 14',
    issueHeadline: 'Early Milestones',
    issueSubhead: 'Saigami, Bully Eater & Apple Black',
    issueLore:
      'Classic early chapters paired with interviews featuring Matt Smith (Barbarian Lord) and She Makes Comics.'
  },
  {
    id: 'satam-14',
    label: 'Saturday AM #14',
    title: 'Saturday AM #14',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '14',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JUN 14',
    issueHeadline: 'Saigami, Bully Eater & TTX',
    issueSubhead: 'Plus Apple Black',
    issueLore:
      'Early chapters of Saigami, Bully Eater, Apple Black, and TTX.'
  },
  {
    id: 'satam-13',
    label: 'Saturday AM #13',
    title: 'Saturday AM #13',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '13',
    footerTopLine: 'ISSUE',
    footerDateLine: 'MAY 14',
    issueHeadline: 'The Core Three',
    issueSubhead: 'Saigami, Bully Eater & Apple Black',
    issueLore:
      'Classic early installments of Saigami, Bully Eater, and Apple Black.'
  },
  {
    id: 'satam-12',
    label: 'Saturday AM #12',
    title: 'Saturday AM #12',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '12',
    footerTopLine: 'ISSUE',
    footerDateLine: 'APR 14',
    issueHeadline: 'Bully Eater & Apple Black',
    issueSubhead: 'Classic Year One Issue',
    issueLore:
      'Classic early installments of Bully Eater, Apple Black, and more.'
  },
  {
    id: 'satam-11',
    label: 'Saturday AM #11',
    title: 'Saturday AM #11',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '11',
    footerTopLine: 'ISSUE',
    footerDateLine: 'MAR 14',
    issueHeadline: 'Saigami, Bully Eater & Apple Black',
    issueSubhead: 'Classic Year One Issue',
    issueLore:
      'Classic early installments of Saigami, Bully Eater, and Apple Black.'
  },
  {
    id: 'satam-10',
    label: 'Saturday AM #10',
    title: 'Saturday AM #10',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '10',
    footerTopLine: 'ISSUE',
    footerDateLine: 'FEB 14',
    issueHeadline: 'Double Digits & First Con Report',
    issueSubhead: 'Apple Black + Convention Coverage',
    issueLore:
      'Saturday AM hits issue #10 with Apple Black and its very first convention report.'
  },
  {
    id: 'satam-9',
    label: 'Saturday AM #9',
    title: 'Saturday AM #9',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '09',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JAN 14',
    issueHeadline: 'Saigami & Bully Eater',
    issueSubhead: 'Classic Year One Issue',
    issueLore:
      'Early chapters of Saigami, Bully Eater, and more.'
  },
  {
    id: 'satam-7',
    label: 'Saturday AM #7',
    title: 'Saturday AM #7',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '07',
    footerTopLine: 'ISSUE',
    footerDateLine: 'DEC 13',
    issueHeadline: 'Bully Eater & Apple Black',
    issueSubhead: 'Classic Year One Issue',
    issueLore:
      'Early chapters of Bully Eater, Apple Black, and more.'
  },
  {
    id: 'satam-6',
    label: 'Saturday AM #6',
    title: 'Saturday AM #6',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '06',
    footerTopLine: 'ISSUE',
    footerDateLine: 'DEC 13',
    issueHeadline: 'Saigami & Apple Black',
    issueSubhead: 'Classic Year One Issue',
    issueLore:
      'Early chapters of Saigami, Apple Black, and more.'
  },
  {
    id: 'satam-5',
    label: 'Saturday AM #5',
    title: 'Saturday AM #5',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '05',
    footerTopLine: 'ISSUE',
    footerDateLine: 'NOV 13',
    issueHeadline: 'Early Core Trio',
    issueSubhead: 'Saigami, Bully Eater & Apple Black',
    issueLore:
      'Early chapters of Saigami, Bully Eater, and Apple Black.'
  },
  {
    id: 'satam-4',
    label: 'Saturday AM #4',
    title: 'Saturday AM #4',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '04',
    footerTopLine: 'ISSUE',
    footerDateLine: 'NOV 13',
    issueHeadline: 'Early Core Trio',
    issueSubhead: 'Saigami, Bully Eater & Apple Black',
    issueLore:
      'Early chapters of Saigami, Bully Eater, and Apple Black.'
  },
  {
    id: 'satam-3',
    label: 'Saturday AM #3',
    title: 'Saturday AM #3',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '03',
    footerTopLine: 'ISSUE',
    footerDateLine: 'NOV 13',
    issueHeadline: 'Bully Eater & Apple Black',
    issueSubhead: 'Classic Year One Issue',
    issueLore:
      'Early chapters of Bully Eater, Apple Black, and more.'
  },
  {
    id: 'satam-2',
    label: 'Saturday AM #2',
    title: 'Saturday AM #2',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '02',
    footerTopLine: 'ISSUE',
    footerDateLine: 'OCT 13',
    issueHeadline: 'The Sophomore Drop',
    issueSubhead: 'Comatose, Apple Black & Bully Eater',
    issueLore:
      'The second issue ever, featuring early chapters of Comatose, Apple Black, and Bully Eater.'
  },
  {
    id: 'satam-1',
    label: 'Saturday AM #1',
    title: 'Saturday AM #1',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: '01',
    footerTopLine: 'ISSUE',
    footerDateLine: 'OCT 13',
    issueHeadline: 'Where It All Began',
    issueSubhead: 'The Original Issue #1 • 2013',
    issueLore:
      'The historic first issue of the global diverse manga revolution, featuring Apple Black, Bully Eater, Comatose, articles, and creator interviews.'
  },
{
    id: 'satpm-monthly-3',
    label: 'Monthly Saturday PM #3',
    title: 'Monthly Saturday PM #3',
    spineBrand: 'pm',
    bookFormat: 'magazine',
    issueNumberBig: '03',
    footerTopLine: 'ISSUE',
    footerDateLine: '2025',
    issueHeadline: 'Max Intensity Seinen',
    issueSubhead: 'Fan x Boy Cover • Gun+Bone & Underground',
    issueLore:
      'Monthly Saturday PM #3 cranks up the intensity with a Fan x Boy cover alongside new chapters of Gun+Bone by Erick Pedrucci and Underground by Japan International Manga Award Bronze winner JR De Bard.',
    coverFile: 'pm_cover_003.jpg'
  },
  {
    id: 'satpm-monthly-2',
    label: 'Monthly Saturday PM #2',
    title: 'Monthly Saturday PM #2',
    spineBrand: 'pm',
    bookFormat: 'magazine',
    issueNumberBig: '02',
    footerTopLine: 'ISSUE',
    footerDateLine: '2025',
    issueHeadline: 'The Trio Strikes Again',
    issueSubhead: 'Fan x Boy Cover • Underground & Gun+Bone',
    issueLore:
      'Continuing the reborn seinen lineup with a Fan x Boy cover and new installments of Underground, Fan x Boy, and Gun+Bone.',
    coverFile: 'pm_cover_004.jpg'
  },
  {
    id: 'satpm-monthly-1',
    label: 'Monthly Saturday PM #1 (2nd Ed.)',
    title: 'Monthly Saturday PM #1',
    spineBrand: 'pm',
    bookFormat: 'magazine',
    issueNumberBig: '01',
    footerTopLine: 'ISSUE',
    footerDateLine: '2025',
    issueHeadline: 'A Seinen Line Reborn',
    issueSubhead: 'Enhanced 2nd Edition • New Cover & Debuts',
    issueLore:
      'Saturday AM’s mature spinoff is reborn as Monthly Saturday PM with enhanced design and edits, launching Fan x Boy and Gun+Bone alongside award-winning Underground.',
    coverFile: 'pm_cover_005.jpg'
  },
  {
    id: 'satpm-23',
    label: 'Saturday PM #23',
    title: 'Saturday PM #23',
    spineBrand: 'pm',
    bookFormat: 'magazine',
    issueNumberBig: '23',
    footerTopLine: 'ISSUE',
    footerDateLine: 'DEC 23',
    issueHeadline: 'Year-End Seinen Finale',
    issueSubhead: 'Uncensored Reaper Inc. + Urban Vogue & Underground',
    issueLore:
      'Closing out the year with an uncensored Reaper Inc., new Urban Vogue, a chapter from Underground Vol. 1, and an article on Hell’s Paradise.',
    coverFile: 'pm_cover_006.jpg'
  },
  {
    id: 'satpm-22',
    label: 'Saturday PM #22',
    title: 'Saturday PM #22',
    spineBrand: 'pm',
    bookFormat: 'magazine',
    issueNumberBig: '22',
    footerTopLine: 'ISSUE',
    footerDateLine: '2023',
    issueHeadline: 'Urban Vogue Launches',
    issueSubhead: 'Deaddie Du Dead, Oblivion Rouge & Underground',
    issueLore:
      'Summer of Manga breakout Urban Vogue launches as a full series alongside Deaddie Du Dead, an Oblivion Rouge update, and Underground.'
  },
  {
    id: 'satpm-21',
    label: 'Saturday PM #21',
    title: 'Saturday PM #21',
    spineBrand: 'pm',
    bookFormat: 'magazine',
    issueNumberBig: '21',
    footerTopLine: 'ISSUE',
    footerDateLine: '2023',
    issueHeadline: 'Underground Vol. 1 Milestone',
    issueSubhead: 'Karim Cover + Exclusive JR De Bard Interview',
    issueLore:
      'Celebrating the launch of Underground Vol. 1 with a new Karim cover, an all-new Chapter 1, an exclusive JR De Bard interview, and extra-long chapters of Oblivion Rouge and Deaddie Du Dead.'
  },
  {
    id: 'satpm-20',
    label: 'Saturday PM #20',
    title: 'Saturday PM #20',
    spineBrand: 'pm',
    bookFormat: 'magazine',
    issueNumberBig: '20',
    footerTopLine: 'ISSUE',
    footerDateLine: 'FEB 23',
    issueHeadline: 'February Seinen Trio',
    issueSubhead: 'Deaddie Du Dead, Oblivion Rouge & Yellow Stringer',
    issueLore:
      'Closes out February 2023 with Deaddie Du Dead, Oblivion Rouge, and Yellow Stringer, plus a candid article on ecchi manga.'
  },
  {
    id: 'satpm-19',
    label: 'Saturday PM #19',
    title: 'Saturday PM #19',
    spineBrand: 'pm',
    bookFormat: 'magazine',
    issueNumberBig: '19',
    footerTopLine: 'ISSUE',
    footerDateLine: 'DEC 22',
    issueHeadline: '5-Year Anniversary Kickoff',
    issueSubhead: 'Yellow Stringer, Oblivion Rouge & Deaddie Du Dead',
    issueLore:
      'Ends 2022 strong with a sneak peek at two upcoming series alongside Yellow Stringer, Oblivion Rouge, and the red-hot Deaddie Du Dead.'
  },
  {
    id: 'satpm-18',
    label: 'Saturday PM #18',
    title: 'Saturday PM #18',
    spineBrand: 'pm',
    bookFormat: 'magazine',
    issueNumberBig: '18',
    footerTopLine: 'ISSUE',
    footerDateLine: 'OCT 22',
    issueHeadline: 'Halloween Sleuths',
    issueSubhead: 'Yellow Stringer Cover + Skyward Dance',
    issueLore:
      'Tony and Naomi of Yellow Stringer take the Halloween cover alongside Oblivion Rouge, Deaddie Du Dead, and Skyward Dance.'
  },
  {
    id: 'satpm-17',
    label: 'Saturday PM #17',
    title: 'Saturday PM #17',
    spineBrand: 'pm',
    bookFormat: 'magazine',
    issueNumberBig: '17',
    footerTopLine: 'ISSUE',
    footerDateLine: '2022',
    issueHeadline: 'Oblivion Rouge Cover Feature',
    issueSubhead: 'Underground Returns + Double Deaddie Du Dead',
    issueLore:
      'PapSouleye Fall’s Oblivion Rouge takes the cover as the battle escalates, joined by the return of Underground and two full chapters of Deaddie Du Dead.'
  },
  {
    id: 'satpm-16',
    label: 'Saturday PM #16',
    title: 'Saturday PM #16',
    spineBrand: 'pm',
    bookFormat: 'magazine',
    issueNumberBig: '16',
    footerTopLine: 'ISSUE',
    footerDateLine: '2022',
    issueHeadline: 'Deaddie Du Dead Debuts',
    issueSubhead: 'Skyward Dance, 4 Strikes & Arcane Breakdown',
    issueLore:
      'Lithuanian creator @aruunas_art debuts Deaddie Du Dead alongside Skyward Dance, 4 Strikes, Oblivion Rouge, Yellow Stringer, and an Arcane breakdown.'
  },
  {
    id: 'satpm-15',
    label: 'Saturday PM #15',
    title: 'Saturday PM #15',
    spineBrand: 'pm',
    bookFormat: 'magazine',
    issueNumberBig: '15',
    footerTopLine: 'ISSUE',
    footerDateLine: '2022',
    issueHeadline: 'Fifteen Issues Strong',
    issueSubhead: 'Yellow Stringer Cover + Revolver Kiss',
    issueLore:
      'Behind a Yellow Stringer cover, Issue #15 packs Underground, Revolver Kiss, 4 Strikes, and Oblivion Rouge, plus an Attack on Titan final season retrospective.'
  },
  {
    id: 'satpm-14',
    label: 'Saturday PM #14',
    title: 'Saturday PM #14',
    spineBrand: 'pm',
    bookFormat: 'magazine',
    issueNumberBig: '14',
    footerTopLine: 'ISSUE',
    footerDateLine: '2021',
    issueHeadline: 'Skyward Dance Debuts',
    issueSubhead: 'Underground, Oblivion Rouge & Kierra Please',
    issueLore:
      'Genji Otori launches Skyward Dance straight from Japan alongside Underground and Oblivion Rouge, with interviews featuring Kierra Please and Reggie Byers.'
  },
  {
    id: 'satpm-13',
    label: 'Saturday PM #13',
    title: 'Saturday PM #13',
    spineBrand: 'pm',
    bookFormat: 'magazine',
    issueNumberBig: '13',
    footerTopLine: 'ISSUE',
    footerDateLine: '2021',
    issueHeadline: 'Global Seinen Five-Pack',
    issueSubhead: 'Underground, Yellow Stringer, 4 Strikes & More',
    issueLore:
      'Features Underground, Yellow Stringer, 4 Strikes, Oblivion Rouge, and Revolver Kiss, rounded out by interviews with Adventurous Animation Studio and cosplayer Noireci.'
  },
  {
    id: 'satpm-12',
    label: 'Saturday PM #12',
    title: 'Saturday PM #12',
    spineBrand: 'pm',
    bookFormat: 'magazine',
    issueNumberBig: '12',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JAN 21',
    issueHeadline: 'Revolver Kiss Debuts',
    issueSubhead: 'African Demon Hunters + 4 Strikes & Incarnate',
    issueLore:
      'Saturday PM kicks off 2021 with South Africa’s Revolver Kiss alongside 4 Strikes, Oblivion Rouge, Incarnate, Yellow Stringer, and a Rooster Fighter feature.'
  },
  {
    id: 'satpm-11',
    label: 'Saturday PM #11',
    title: 'Saturday PM #11',
    spineBrand: 'pm',
    bookFormat: 'magazine',
    issueNumberBig: '11',
    footerTopLine: 'ISSUE',
    footerDateLine: 'DEC 20',
    issueHeadline: 'Welcoming 2021',
    issueSubhead: 'Oblivion Rouge, Underground & Incarnate',
    issueLore:
      'Global seinen action from Senegal, the USA, and Italy headline alongside a profile of Weekly Young Jump.'
  },
  {
    id: 'satpm-10',
    label: 'Saturday PM #10',
    title: 'Saturday PM #10',
    spineBrand: 'pm',
    bookFormat: 'magazine',
    issueNumberBig: '10',
    footerTopLine: 'ISSUE',
    footerDateLine: 'FALL 20',
    issueHeadline: 'Oblivion Rouge Debuts',
    issueSubhead: 'Afrofuturism Thriller + Tokyo Ghoul Feature',
    issueLore:
      'Senegal’s Oblivion Rouge debuts alongside Codename: Villain, Yellow Stringer, 4 Strikes, Rhoans, and Underground, plus articles on Cotori Clothing and Tokyo Ghoul.'
  },
  {
    id: 'satpm-9',
    label: 'Saturday PM #9',
    title: 'Saturday PM #9',
    spineBrand: 'pm',
    bookFormat: 'magazine',
    issueNumberBig: '09',
    footerTopLine: 'ISSUE',
    footerDateLine: '2020',
    issueHeadline: 'Rhoans & Free Poster',
    issueSubhead: 'Yellow Stringer, 4 Strikes & Codename: Villain',
    issueLore:
      'Features comedy-action hit Rhoans (with a free poster), Yellow Stringer’s mummy mystery, 4 Strikes, Codename: Villain, and Underground.'
  },
  {
    id: 'satpm-8',
    label: 'Saturday PM #8',
    title: 'Saturday PM #8',
    spineBrand: 'pm',
    bookFormat: 'magazine',
    issueNumberBig: '08',
    footerTopLine: 'ISSUE',
    footerDateLine: 'JAN 20',
    issueHeadline: '4 Strikes Goes Exclusive',
    issueSubhead: 'Underground, Yellow Stringer & Tony Isabella',
    issueLore:
      'First issue of 2020 brings remastered 4 Strikes alongside Underground, Yellow Stringer, Rhoan, and Codename: Villain, plus an interview with Black Lightning creator Tony Isabella.'
  },
  {
    id: 'satpm-7',
    label: 'Saturday PM #7',
    title: 'Saturday PM #7',
    spineBrand: 'pm',
    bookFormat: 'magazine',
    issueNumberBig: '07',
    footerTopLine: 'ISSUE',
    footerDateLine: 'DEC 19',
    issueHeadline: 'Underground Cover & Rhoan Debut',
    issueSubhead: 'Outland & Kingdom of Assassins',
    issueLore:
      'JR De Bard’s Underground commands the cover as Filipino comedy-action series Rhoan debuts alongside Outland and Kingdom of Assassins.'
  },
  {
    id: 'satpm-6',
    label: 'Saturday PM #6',
    title: 'Saturday PM #6',
    spineBrand: 'pm',
    bookFormat: 'magazine',
    issueNumberBig: '06',
    footerTopLine: 'ISSUE',
    footerDateLine: '2019',
    issueHeadline: 'Codename: Villain Debuts',
    issueSubhead: 'Outland, Kingdom of Assassins & Underground',
    issueLore:
      'Saudi Arabian creators launch Codename: Villain alongside new chapters of Outland, Kingdom of Assassins, and Underground.'
  },
  {
    id: 'satpm-5',
    label: 'Saturday PM #5',
    title: 'Saturday PM #5',
    spineBrand: 'pm',
    bookFormat: 'magazine',
    issueNumberBig: '05',
    footerTopLine: 'ISSUE',
    footerDateLine: '2019',
    issueHeadline: 'Outland Debuts',
    issueSubhead: 'Yellow Stringer, Underground & Kingdom of Assassins',
    issueLore:
      'Rashard Millhouse debuts Outland alongside Yellow Stringer, Underground, and Kingdom of Assassins, plus interviews with the Codename: Villain team.'
  },
  {
    id: 'satpm-4',
    label: 'Saturday PM #4',
    title: 'Saturday PM #4',
    spineBrand: 'pm',
    bookFormat: 'magazine',
    issueNumberBig: '04',
    footerTopLine: 'ISSUE',
    footerDateLine: '2019',
    issueHeadline: 'Underground Debuts',
    issueSubhead: 'Yellow Stringer & Yasuke, the Black Samurai',
    issueLore:
      'JR De Bard launches Underground alongside Yellow Stringer and Robert Burhans’s Yasuke, the Black Samurai.'
  },
  {
    id: 'satpm-3',
    label: 'Saturday PM #3',
    title: 'Saturday PM #3',
    spineBrand: 'pm',
    bookFormat: 'magazine',
    issueNumberBig: '03',
    footerTopLine: 'ISSUE',
    footerDateLine: '2018',
    issueHeadline: 'Yasuke, Black Samurai Debuts',
    issueSubhead: 'Bacassi by Whyt Manga + Interviews',
    issueLore:
      'Debuts Yasuke, Black Samurai alongside Whyt Manga’s Bacassi and an interview with Danger Zone One writer Midnight.'
  },
  {
    id: 'satpm-2',
    label: 'Saturday PM #2',
    title: 'Saturday PM #2',
    spineBrand: 'pm',
    bookFormat: 'magazine',
    issueNumberBig: '02',
    footerTopLine: 'ISSUE',
    footerDateLine: '2018',
    issueHeadline: 'Bacassi Debuts',
    issueSubhead: 'Dark Web, Quick Draw & Yellow Stringer',
    issueLore:
      'Whyt Manga launches Bacassi alongside Dark Web, Quick Draw, and Yellow Stringer, plus an interview with DMZ writer Brian Wood.'
  },
  {
    id: 'satpm-1',
    label: 'Saturday PM #1',
    title: 'Saturday PM #1',
    spineBrand: 'pm',
    bookFormat: 'magazine',
    issueNumberBig: '01',
    footerTopLine: 'ISSUE',
    footerDateLine: '2017',
    issueHeadline: 'The Start of a Seinen Era',
    issueSubhead: 'Quick Draw, Yellow Stringer & Dark Web',
    issueLore:
      'The inaugural issue of Saturday PM featuring mature stories Quick Draw, Yellow Stringer, and Dark Web, plus a cosplay interview with Lorna Ciani.'
  },
  {
    id: 'special-satwars-frontlines',
    label: 'Saturday Wars: Frontlines (2025 Special)',
    title: 'Saturday Wars: Frontlines',
    spineBrand: 'am',
    bookFormat: 'magazine',
    issueNumberBig: 'SW',
    footerTopLine: 'ISSUE',
    footerDateLine: 'SUM 25',
    issueHeadline: 'The Multiverse Crossover Returns',
    issueSubhead: '5 All-New Summer of Manga 2025 Stories',
    issueLore:
      'Saturday Wars returns with five brand-new short stories showing another side of the cosmic battle to save all life, crafted by global creators from the 2025 class of Summer of Manga.'
  }
];
// Auto-map sequential R2 cover filenames onto any preset without an explicit coverFile
const COVER_EXT = 'jpg'; // change to 'png' if your R2 files are PNGs

const AM_EXPLICIT_SKIP = new Set([
  'satam-startup-guide',
  'satam-fcbd-2020',
  'satam-jeyodin-oneshots-1',
  'special-satwars-frontlines'
]);

const pad3 = (n: number) => String(n).padStart(3, '0');

let amIndex = 25; // satam-149 is cover_024, so satam-148 starts at cover_025
let pmIndex = 7;  // satpm-23 is pm_cover_006, so satpm-22 starts at pm_cover_007

for (const preset of ISSUE_PRESETS) {
  if (preset.coverFile) continue; // keep all explicitly mapped covers (170–149, PM Monthly 1–3, PM 23)

  if (preset.spineBrand === 'am' && !AM_EXPLICIT_SKIP.has(preset.id)) {
    if (amIndex <= 99) {
      preset.coverFile = `cover_${pad3(amIndex)}.${COVER_EXT}`;
      amIndex++;
    }
  } else if (preset.spineBrand === 'pm') {
    if (pmIndex <= 28) {
      preset.coverFile = `pm_cover_${pad3(pmIndex)}.${COVER_EXT}`;
      pmIndex++;
    }
  }
}