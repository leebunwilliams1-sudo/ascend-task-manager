import type { Motivation } from "@/lib/types";

type Seed = { text: string; author: string; tag: string };

const SEED_QUOTES: Seed[] = [
  { text: "The secret of getting ahead is getting started.", author: "Mark Twain", tag: "Start" },
  { text: "Discipline is choosing between what you want now and what you want most.", author: "Abraham Lincoln", tag: "Discipline" },
  { text: "You do not rise to the level of your goals. You fall to the level of your systems.", author: "James Clear", tag: "Systems" },
  { text: "It does not matter how slowly you go as long as you do not stop.", author: "Confucius", tag: "Persistence" },
  { text: "Action is the foundational key to all success.", author: "Pablo Picasso", tag: "Action" },
  { text: "Small deeds done are better than great deeds planned.", author: "Peter Marshall", tag: "Progress" },
  { text: "The future depends on what you do today.", author: "Mahatma Gandhi", tag: "Today" },
  { text: "Amateurs sit and wait for inspiration. The rest of us just get up and go to work.", author: "Stephen King", tag: "Work" },
  { text: "Motivation gets you going, but discipline keeps you growing.", author: "John C. Maxwell", tag: "Discipline" },
  { text: "You are never too old to set another goal or to dream a new dream.", author: "C.S. Lewis", tag: "Dreams" },
  { text: "Quality is not an act, it is a habit.", author: "Aristotle", tag: "Habits" },
  { text: "The way to get started is to quit talking and begin doing.", author: "Walt Disney", tag: "Start" },
  { text: "Success is the sum of small efforts repeated day in and day out.", author: "Robert Collier", tag: "Consistency" },
  { text: "Do the hard jobs first. The easy jobs will take care of themselves.", author: "Dale Carnegie", tag: "Focus" },
  { text: "Energy and persistence conquer all things.", author: "Benjamin Franklin", tag: "Persistence" },
  { text: "Great things are done by a series of small things brought together.", author: "Vincent van Gogh", tag: "Progress" },
  { text: "If you want to lift yourself up, lift up someone else.", author: "Booker T. Washington", tag: "Service" },
  { text: "There are no traffic jams along the extra mile.", author: "Roger Staubach", tag: "Effort" },
  { text: "A goal without a plan is just a wish.", author: "Antoine de Saint-Exupéry", tag: "Planning" },
  { text: "Start where you are. Use what you have. Do what you can.", author: "Arthur Ashe", tag: "Start" },
  { text: "The best way to predict the future is to create it.", author: "Peter Drucker", tag: "Ownership" },
  { text: "Courage is not the absence of fear, it is action in spite of it.", author: "Nelson Mandela", tag: "Courage" },
  { text: "You miss 100% of the shots you don't take.", author: "Wayne Gretzky", tag: "Risk" },
  { text: "Nothing will work unless you do.", author: "Maya Angelou", tag: "Action" },
  { text: "Ordinary people can do extraordinary things when they commit.", author: "Anonymous", tag: "Commitment" },
  { text: "Don't watch the clock; do what it does. Keep going.", author: "Sam Levenson", tag: "Momentum" },
  { text: "Focus on being productive instead of busy.", author: "Tim Ferriss", tag: "Focus" },
  { text: "The pain of discipline is far less than the pain of regret.", author: "Sarah Bombell", tag: "Discipline" },
  { text: "One day or day one. You decide.", author: "Anonymous", tag: "Start" },
  { text: "Progress, not perfection.", author: "Anonymous", tag: "Progress" },
  { text: "You don't have to be great to start, but you have to start to be great.", author: "Zig Ziglar", tag: "Start" },
  { text: "A little progress each day adds up to big results.", author: "Satya Nani", tag: "Progress" },
  { text: "Hard work beats talent when talent doesn't work hard.", author: "Tim Notke", tag: "Effort" },
  { text: "The best time to plant a tree was 20 years ago. The second best time is now.", author: "Chinese Proverb", tag: "Today" },
  { text: "Everything you've ever wanted is on the other side of fear.", author: "George Addair", tag: "Courage" },
  { text: "Identify your problems but give your power and energy to solutions.", author: "Tony Robbins", tag: "Focus" },
  { text: "What we fear doing most is usually what we most need to do.", author: "Tim Ferriss", tag: "Courage" },
  { text: "Either you run the day or the day runs you.", author: "Jim Rohn", tag: "Ownership" },
  { text: "Well done is better than well said.", author: "Benjamin Franklin", tag: "Action" },
  { text: "Don't count the days, make the days count.", author: "Muhammad Ali", tag: "Today" },
  { text: "Success usually comes to those who are too busy to be looking for it.", author: "Henry David Thoreau", tag: "Work" },
  { text: "You are what you do, not what you say you'll do.", author: "Carl Jung", tag: "Identity" },
  { text: "Do something today that your future self will thank you for.", author: "Sean Patrick Flanery", tag: "Future" },
  { text: "Fall seven times, stand up eight.", author: "Japanese Proverb", tag: "Persistence" },
  { text: "The cave you fear to enter holds the treasure you seek.", author: "Joseph Campbell", tag: "Courage" },
  { text: "Discipline equals freedom.", author: "Jocko Willink", tag: "Discipline" },
  { text: "Every action you take is a vote for the person you wish to become.", author: "James Clear", tag: "Identity" },
  { text: "Simplicity boils down to two steps: identify the essential, eliminate the rest.", author: "Leo Babauta", tag: "Simplicity" },
  { text: "Whether you think you can or think you can't, you're right.", author: "Henry Ford", tag: "Mindset" },
  { text: "Kill the boy and let the man be born.", author: "George R.R. Martin", tag: "Growth" },
  { text: "Your calm mind is the ultimate weapon against your challenges.", author: "Bryant McGill", tag: "Mindset" },
  { text: "Do what you can, with what you have, where you are.", author: "Theodore Roosevelt", tag: "Action" },
  { text: "There are no shortcuts to any place worth going.", author: "Beverly Sills", tag: "Effort" },
  { text: "Dream big. Start small. Act now.", author: "Robin Sharma", tag: "Start" },
  { text: "Focus is the art of knowing what to ignore.", author: "James Clear", tag: "Focus" },
  { text: "The man who moves a mountain begins by carrying away small stones.", author: "Confucius", tag: "Progress" },
  { text: "If it matters, you'll find a way. If it doesn't, you'll find an excuse.", author: "Ryan Blair", tag: "Commitment" },
  { text: "Discipline is the bridge between goals and accomplishment.", author: "Jim Rohn", tag: "Discipline" },
  { text: "Be so good they can't ignore you.", author: "Steve Martin", tag: "Craft" },
  { text: "The only way to do great work is to love what you do.", author: "Steve Jobs", tag: "Craft" },
  { text: "You don't need more time. You need more intention.", author: "Anonymous", tag: "Focus" },
  { text: "Courage doesn't always roar. Sometimes it's the quiet voice saying I'll try again tomorrow.", author: "Mary Anne Radmacher", tag: "Courage" },
  { text: "Tiny changes, remarkable results.", author: "James Clear", tag: "Habits" },
  { text: "Winners are not people who never fail, but people who never quit.", author: "Anonymous", tag: "Persistence" },
  { text: "A river cuts through rock not because of its power, but because of its persistence.", author: "James Watkins", tag: "Persistence" },
  { text: "Stop waiting for the perfect moment. Take the moment and make it perfect.", author: "Zoey Sayward", tag: "Today" },
  { text: "Success is not final; failure is not fatal. It is the courage to continue that counts.", author: "Winston Churchill", tag: "Courage" },
  { text: "The more you sweat in practice, the less you bleed in battle.", author: "Anonymous", tag: "Effort" },
  { text: "Make it so simple you can't say no.", author: "BJ Fogg", tag: "Systems" },
  { text: "You can do anything, but you can't do everything.", author: "David Allen", tag: "Simplicity" },
  { text: "Guard your time fiercely. It is the only currency that doesn't refund.", author: "Anonymous", tag: "Time" },
  { text: "The best project you'll ever work on is you.", author: "Anonymous", tag: "Growth" },
  { text: "Done is better than perfect.", author: "Sheryl Sandberg", tag: "Action" },
  { text: "Start shaping your own day. Stop shaping your own excuses.", author: "Anonymous", tag: "Ownership" },
  { text: "If you're going through hell, keep going.", author: "Winston Churchill", tag: "Persistence" },
  { text: "How we spend our days is, of course, how we spend our lives.", author: "Annie Dillard", tag: "Time" },
  { text: "He who has a why to live can bear almost any how.", author: "Friedrich Nietzsche", tag: "Purpose" },
  { text: "Confidence comes from keeping promises to yourself.", author: "Anonymous", tag: "Identity" },
  { text: "It's not about having time. It's about making time.", author: "Anonymous", tag: "Time" },
  { text: "Every master was once a disaster.", author: "T. Harv Eker", tag: "Growth" },
  { text: "Slow is smooth, smooth is fast.", author: "Navy SEAL Maxim", tag: "Craft" },
  { text: "The obstacle is the way.", author: "Marcus Aurelius", tag: "Mindset" },
  { text: "Waste no more time arguing what a good person should be. Be one.", author: "Marcus Aurelius", tag: "Identity" },
  { text: "You have power over your mind, not outside events. Realize this and you will find strength.", author: "Marcus Aurelius", tag: "Mindset" },
  { text: "Limitless undying love which shines around me like a million suns.", author: "John Lennon", tag: "Energy" },
  { text: "A year from now you may wish you had started today.", author: "Karen Lamb", tag: "Start" },
  { text: "Consistency is what transforms average into excellence.", author: "Anonymous", tag: "Consistency" },
  { text: "When you feel like quitting, remember why you started.", author: "Anonymous", tag: "Persistence" },
  { text: "Do it with passion or not at all.", author: "Rosa Nouchette Carey", tag: "Energy" },
  { text: "You're allowed to be a masterpiece and a work in progress at the same time.", author: "Sophia Bush", tag: "Growth" },
  { text: "Discomfort is the price of admission to a meaningful life.", author: "Susan David", tag: "Courage" },
  { text: "The goal is not to be better than others, but better than your previous self.", author: "Anonymous", tag: "Growth" },
  { text: "You get one life. Make it count in the small hours.", author: "Anonymous", tag: "Purpose" },
  { text: "Energy flows where attention goes.", author: "Tony Robbins", tag: "Focus" },
  { text: "If you want something you never had, do something you've never done.", author: "Anonymous", tag: "Courage" },
];

const KEY = "ascend-quote-pool-v1";

function stableKey(text: string): string {
  let hash = 5381;
  for (let i = 0; i < text.length; i += 1) {
    hash = ((hash << 5) + hash + text.charCodeAt(i)) | 0;
  }
  return `q_${Math.abs(hash).toString(36)}`;
}

export const QUOTE_POOL: Motivation[] = SEED_QUOTES.map((quote, index) => ({
  key: `${stableKey(quote.text)}_${index}`,
  text: quote.text,
  author: quote.author,
  tag: quote.tag,
}));

export const QUOTE_POOL_VERSION = KEY;

function seededPermutation(seed: number): number[] {
  const order = QUOTE_POOL.map((_, index) => index);
  let state = (seed % 2147483647) || 7;
  const random = () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/** Endless, non-repeating-until-exhausted feed of quotes. */
export function quoteBatch(cursor: number, seed: number, count = 8): Motivation[] {
  const order = seededPermutation(seed);
  const start = Math.max(0, Math.floor(cursor));
  return Array.from({ length: count }, (_, i) => {
    const position = start + i;
    return QUOTE_POOL[order[position % order.length]];
  });
}

export function quoteOfTheDay(day: string): Motivation {
  const seed = day.split("-").reduce((acc, part) => acc + Number(part), 0);
  const order = seededPermutation(seed + 31);
  return QUOTE_POOL[order[0]];
}
