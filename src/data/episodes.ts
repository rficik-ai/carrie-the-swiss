// Season 1. Titles stay in English (the reels are in English).
// `date` = planned Instagram release (YYYY-MM-DD); status is computed in the browser.
export type Episode = {
  n: string;
  title: string;
  topic: 'intro' | 'pedigrees' | 'health' | 'shows' | 'history' | 'genetics' | 'breeding' | 'buying' | 'ownership';
  date: string | null;
  parts?: string[];
  image?: string; // /assets/ep/epXX.jpg once covers are added
  yt?: string[]; // YouTube video IDs (one per part)
  mp4?: string[]; // until a part is on YouTube: the finished file itself (Higgsfield CDN), one per part
  partDates?: string[]; // release day of each part (a part plays only from that day)
};
export const CDN = 'https://d2ol7oe51mr4n9.cloudfront.net/user_3FPAK2UslvAxxYzOCjOXqZRN8Bf/';

export const YOUTUBE = 'https://www.youtube.com/@carrietheswiss';
export const INSTAGRAM = 'https://www.instagram.com/carrietheswiss/';

export const EPISODES: Episode[] = [
  { n: '01', yt: ['X3Jk2eiYhIY'], title: "Hi, I'm Carrie", image: '/assets/ep/ep01.jpg', topic: 'intro', date: '2026-10-05' },
  { n: '02', yt: ['Yvk1WvQdryU'], title: 'What is FCI?', image: '/assets/ep/ep02.jpg', topic: 'pedigrees', date: '2026-10-06' },
  { n: '03', yt: ['QkrWGUTaPgA'], title: 'Pedigree ≠ the whole story', image: '/assets/ep/ep03.jpg', topic: 'pedigrees', date: '2026-10-07' },
  { n: '04', yt: ['HMryprY6Hxc'], title: 'Health tests decoded', image: '/assets/ep/ep04.jpg', topic: 'health', date: '2026-10-09' },
  { n: '05', yt: ['5gqIdcRQu4U'], title: 'Inside the show ring', image: '/assets/ep/ep05.jpg', topic: 'shows', date: '2026-10-12' },
  { n: '06', yt: ['_4M-m_QHh6o'], title: 'The show that saved my breed', image: '/assets/ep/ep06.jpg', topic: 'history', date: '2026-10-14' },
  { n: '07', yt: ['I5Ef4M4tZhA'], title: 'My three colours', image: '/assets/ep/ep07.jpg', topic: 'genetics', date: '2026-10-16' },
  { n: '08', yt: ['afU-00GUDLI'], title: 'A responsible litter', image: '/assets/ep/ep08.jpg', topic: 'breeding', date: '2026-10-19' },
  { n: '09', yt: ['xX_iClvxNFE', 'mia5S8l_G1E', '9hbxDt4QBtk'], title: "Why a good puppy isn't cheap", image: '/assets/ep/ep09.jpg', topic: 'buying', date: '2026-10-21', parts: ['The mom', 'One litter', 'My whole life'] },
  { n: '10', yt: ['pURD5ug_J28', 'T-BRePEW01U', 'RNasucpPOK0'], partDates: ['2026-11-04', '2026-11-06', '2026-11-06'], title: 'What to ask a breeder', image: '/assets/ep/ep10.jpg', topic: 'buying', date: '2026-11-04', parts: ['The parents', 'The puppy', 'After you say yes'] },
  { n: '11', yt: ['_pEpgKw0TfM'], partDates: ['2026-11-06'], title: 'My breed evaluation', image: '/assets/ep/ep11.jpg', topic: 'breeding', date: '2026-11-06' },
  { n: '12', mp4: [CDN + 'b4f382ae-535c-4e0f-a50e-cf925266c4d9.mp4'], title: 'Season one: the finale', image: '/assets/ep/ep12.jpg', topic: 'ownership', date: '2026-11-13' },
];

// Season two and later: not on the film's shelf (it holds twelve books), shown under the film on shelves of their own (Seasons.astro, D-005 A).
// each plays only from its release day (Seasons.astro passes `date` as the part date; the play button is hidden before).
export const LATER: (Episode & { season: number })[] = [
  { season: 2, n: '13', mp4: [CDN + '234b4140-5f50-491e-8463-163924c9b504.mp4'], title: 'A very big puppy', image: '/assets/ep/ep13.jpg', topic: 'ownership', date: '2026-11-16' },
  { season: 2, n: '14', mp4: [CDN + 'e8e970d7-4b76-4aec-8a9f-e16ea5227423.mp4'], title: 'Hair: yes. Drool: barely.', image: '/assets/ep/ep14.jpg', topic: 'ownership', date: '2026-11-18' },
  { season: 2, n: '15', mp4: [CDN + 'f4507c5b-0684-41f6-ab18-ec1a136e40b8.mp4'], title: 'Sixty kilos on a leash', image: '/assets/ep/ep15.jpg', topic: 'ownership', date: '2026-11-20' },
  { season: 2, n: '16', mp4: [CDN + '5af26762-2279-4d83-a163-beb423446212.mp4'], title: 'Home alone: the honest version', image: '/assets/ep/ep16.jpg', topic: 'ownership', date: '2026-11-23' },
  { season: 2, n: '17', mp4: [CDN + 'dc3e1939-4075-4b2a-bbda-113df60650fa.mp4'], title: 'Not your running buddy', image: '/assets/ep/ep17.jpg', topic: 'ownership', date: '2026-11-25' },
  { season: 2, n: '18', mp4: [CDN + '4b617214-89db-4afe-b4cc-6ddba2d325af.mp4'], title: 'Kids, cats and other dogs', image: '/assets/ep/ep18.jpg', topic: 'ownership', date: '2026-11-27' },
  { season: 2, n: '19', mp4: [CDN + '756d81a0-0958-49d4-9ee5-60cfebaaf092.mp4'], title: 'Boy or girl?', image: '/assets/ep/ep19.jpg', topic: 'buying', date: '2026-11-30' },
  { season: 2, n: '20', mp4: [CDN + 'bbf96555-0c8d-489b-a066-70afb0c3f78d.mp4'], title: 'My health, honestly', image: '/assets/ep/ep20.jpg', topic: 'health', date: '2026-12-02' },
  { season: 2, n: '21', yt: ['MLpPiLCqApM'], mp4: [CDN + '64c6b50d-e7c5-42bf-bf94-ebf138d6fab0.mp4'], title: "It's in my genes", image: '/assets/ep/ep21.jpg', topic: 'genetics', date: '2026-12-04' },
  { season: 2, n: '22', yt: ['8Fs6DaG0Eic'], mp4: [CDN + '2c646f71-cca1-4ca7-accf-58d4b3d2fe7d.mp4'], title: 'What I really cost', image: '/assets/ep/ep22.jpg', topic: 'buying', date: '2026-12-16' },
  { season: 2, n: '23', yt: ['7YhMVgVbCYo'], mp4: [CDN + 'f4754bb1-ed87-4ba7-ac23-2d6b50fcfe26.mp4'], title: 'Adopt? Yes. Easy? No.', image: '/assets/ep/ep23.jpg', topic: 'buying', date: '2026-12-18' },
  { season: 2, n: '24', mp4: [CDN + '11452b4a-ab79-45c4-bc24-72ee70664171.mp4'], title: 'So… is a Swissy right for you?', image: '/assets/ep/ep24.jpg', topic: 'buying', date: '2026-12-21' },
  { season: 3, n: '25', mp4: [CDN + 'f1b1c949-eb8c-479a-aee0-ed416bb65d96.mp4'], title: 'A puppy under the tree? Wait.', image: '/assets/ep/ep25.jpg', topic: 'buying', date: '2026-12-23' },
  { season: 3, n: '26', mp4: [CDN + '75c58d14-41d2-4972-b41c-d809ffc96be9.mp4'], title: 'Swissy or Berner? How to tell us apart.', image: '/assets/ep/ep26.jpg', topic: 'history', date: '2026-12-28' },
  { season: 3, n: '27', mp4: [CDN + '6bda7594-536c-4f75-8848-ec34b2f6d354.mp4'], title: 'Swissy in a flat?', image: '/assets/ep/ep27.jpg', topic: 'ownership', date: '2026-12-30' },
  { season: 3, n: '28', mp4: [CDN + 'df4941c4-aa76-4ec3-a8b8-65d7cd4ba57b.mp4'], title: 'The Swissy lick', image: '/assets/ep/ep28.jpg', topic: 'health', date: '2027-01-04' },
  { season: 3, n: '29', mp4: [CDN + '05b17848-d452-4d22-9b83-17c8352267dd.mp4'], title: 'How big do we get?', image: '/assets/ep/ep29.jpg', topic: 'ownership', date: '2027-01-06' },
  { season: 3, n: '30', mp4: [CDN + '82fdb17f-5868-4e7e-99ed-90fbd8ddddee.mp4'], title: 'Swissies and kids', image: '/assets/ep/ep30.jpg', topic: 'ownership', date: '2027-01-08' },
  { season: 3, n: '31', mp4: [CDN + 'cbdf17c6-12b9-467f-a5cb-017a0edddcb5.mp4'], title: 'Hot or cold? Swissy weather', image: '/assets/ep/ep31.jpg', topic: 'health', date: '2027-01-11' },
  { season: 3, n: '32', mp4: [CDN + '4c2b11f5-1fbf-43ef-9de3-f3a61c1e9b32.mp4'], title: 'Brushing a Swissy', image: '/assets/ep/ep32.jpg', topic: 'ownership', date: '2027-01-13' },
];
