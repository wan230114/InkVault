"use client";

import React, { useState, useCallback, useEffect, useRef, useMemo } from "react";
import { cn } from "@/lib/utils";
import { SmileIcon, SearchIcon, ClockIcon, CatIcon, UtensilsIcon, TreePineIcon, PlaneIcon, BriefcaseIcon, HashIcon, PaletteIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

// Static emoji map organized by category
const EMOJI_MAP: Record<string, { emoji: string; name: string; keywords: string[] }[]> = {
  "Smileys & People": [
    { emoji: "😀", name: "grinning", keywords: ["grin", "happy", "smile"] },
    { emoji: "😃", name: "smiley", keywords: ["happy", "joy"] },
    { emoji: "😄", name: "smile", keywords: ["happy", "joy", "laugh"] },
    { emoji: "😁", name: "grin", keywords: ["happy", "teeth"] },
    { emoji: "😆", name: "laughing", keywords: ["laugh", "squint"] },
    { emoji: "😅", name: "sweat smile", keywords: ["sweat", "nervous", "laugh"] },
    { emoji: "🤣", name: "rolling laughing", keywords: ["rofl", "rolling", "floor"] },
    { emoji: "😂", name: "joy", keywords: ["tears", "laugh", "cry"] },
    { emoji: "🙂", name: "slightly smiling", keywords: ["slight", "smile"] },
    { emoji: "😉", name: "wink", keywords: ["wink", "eye"] },
    { emoji: "😊", name: "blush", keywords: ["blush", "happy", "flushed"] },
    { emoji: "😇", name: "innocent", keywords: ["innocent", "halo", "angel"] },
    { emoji: "🥰", name: "smiling heart", keywords: ["love", "heart", "happy"] },
    { emoji: "😍", name: "heart eyes", keywords: ["love", "heart", "eyes"] },
    { emoji: "🤩", name: "star struck", keywords: ["star", "eyes", "excited"] },
    { emoji: "😘", name: "kissing heart", keywords: ["kiss", "love", "heart"] },
    { emoji: "😋", name: "yum", keywords: ["tongue", "delicious", "tasty"] },
    { emoji: "😛", name: "tongue", keywords: ["tongue", "silly"] },
    { emoji: "😜", name: "wink tongue", keywords: ["wink", "tongue", "silly"] },
    { emoji: "🤪", name: "zany", keywords: ["crazy", "zany", "goofy"] },
    { emoji: "😎", name: "cool", keywords: ["cool", "sunglasses"] },
    { emoji: "🤗", name: "hugging", keywords: ["hug", "hugging", "embrace"] },
    { emoji: "🤔", name: "thinking", keywords: ["think", "wonder", "hmm"] },
    { emoji: "🤫", name: "shushing", keywords: ["quiet", "shh", "secret"] },
    { emoji: "🤭", name: "hand over mouth", keywords: ["giggle", "oops"] },
    { emoji: "😴", name: "sleeping", keywords: ["sleep", "zzz", "tired"] },
    { emoji: "😢", name: "crying", keywords: ["cry", "sad", "tear"] },
    { emoji: "😭", name: "sobbing", keywords: ["sob", "cry", "sad"] },
    { emoji: "😤", name: "angry", keywords: ["angry", "huff", "mad"] },
    { emoji: "😱", name: "screaming", keywords: ["scream", "fear", "shock"] },
    { emoji: "🥺", name: "pleading", keywords: ["please", "puppy", "eyes"] },
    { emoji: "🤡", name: "clown", keywords: ["clown", "funny", "silly"] },
    { emoji: "👻", name: "ghost", keywords: ["ghost", "boo", "spooky"] },
    { emoji: "🤖", name: "robot", keywords: ["robot", "bot", "machine"] },
    { emoji: " poop", name: "poop", keywords: ["poop", "shit"] },
    { emoji: "👎", name: "thumbs down", keywords: ["dislike", "down", "no"] },
    { emoji: "👋", name: "waving", keywords: ["wave", "hello", "bye"] },
    { emoji: "🤚", name: "raised hand", keywords: ["hand", "stop", "raise"] },
    { emoji: "✋", name: "hand", keywords: ["hand", "stop", "high five"] },
    { emoji: "👌", name: "ok hand", keywords: ["ok", "perfect", "nice"] },
    { emoji: "✌️", name: "victory", keywords: ["peace", "victory", "two"] },
    { emoji: "🤞", name: "crossed fingers", keywords: ["luck", "hope", "cross"] },
    { emoji: "🙏", name: "pray", keywords: ["pray", "please", "thanks"] },
    { emoji: "💪", name: "muscle", keywords: ["strong", "muscle", "flex"] },
    { emoji: "👋", name: "waving", keywords: ["hello", "goodbye", "wave"] },
  ],
  "Animals & Nature": [
    { emoji: "🐱", name: "cat", keywords: ["cat", "kitten", "kitty", "meow"] },
    { emoji: "🐶", name: "dog", keywords: ["dog", "puppy", "woof"] },
    { emoji: "🐭", name: "mouse", keywords: ["mouse", "rat"] },
    { emoji: "🐹", name: "hamster", keywords: ["hamster", "pet"] },
    { emoji: "🐰", name: "rabbit", keywords: ["rabbit", "bunny"] },
    { emoji: "🦊", name: "fox", keywords: ["fox"] },
    { emoji: "🐻", name: "bear", keywords: ["bear"] },
    { emoji: "🐼", name: "panda", keywords: ["panda"] },
    { emoji: "🐨", name: "koala", keywords: ["koala"] },
    { emoji: "🐯", name: "tiger", keywords: ["tiger"] },
    { emoji: "🦁", name: "lion", keywords: ["lion"] },
    { emoji: "🐮", name: "cow", keywords: ["cow", "moo"] },
    { emoji: "🐷", name: "pig", keywords: ["pig", "oink"] },
    { emoji: "🐸", name: "frog", keywords: ["frog", "toad"] },
    { emoji: "🐵", name: "monkey", keywords: ["monkey"] },
    { emoji: "🐔", name: "chicken", keywords: ["chicken"] },
    { emoji: "🐧", name: "penguin", keywords: ["penguin"] },
    { emoji: "🐦", name: "bird", keywords: ["bird", "fly"] },
    { emoji: "🦋", name: "butterfly", keywords: ["butterfly", "insect"] },
    { emoji: "🐢", name: "turtle", keywords: ["turtle", "tortoise"] },
    { emoji: "🐛", name: "bug", keywords: ["bug", "insect"] },
    { emoji: "🐝", name: "bee", keywords: ["bee", "honey", "buzz"] },
    { emoji: "🌻", name: "sunflower", keywords: ["sunflower", "flower"] },
    { emoji: "🌹", name: "rose", keywords: ["rose", "flower", "love"] },
    { emoji: "🌺", name: "hibiscus", keywords: ["hibiscus", "flower"] },
    { emoji: "🌸", name: "cherry blossom", keywords: ["cherry", "blossom", "spring"] },
    { emoji: "🍀", name: "four leaf clover", keywords: ["clover", "luck", "green"] },
    { emoji: "🌴", name: "palm tree", keywords: ["palm", "tree", "beach"] },
    { emoji: "🌲", name: "evergreen tree", keywords: ["tree", "evergreen", "pine"] },
    { emoji: "🌳", name: "deciduous tree", keywords: ["tree", "nature"] },
    { emoji: "🍃", name: "leaf fluttering", keywords: ["leaf", "nature", "wind"] },
    { emoji: "🌍", name: "earth", keywords: ["earth", "globe", "world"] },
    { emoji: "🌙", name: "crescent moon", keywords: ["moon", "night", "crescent"] },
    { emoji: "⭐", name: "star", keywords: ["star", "glow"] },
    { emoji: "🌈", name: "rainbow", keywords: ["rainbow", "colors", "pride"] },
    { emoji: "🔥", name: "fire", keywords: ["fire", "hot", "lit"] },
    { emoji: "💧", name: "droplet", keywords: ["water", "droplet", "drop"] },
    { emoji: "❄️", name: "snowflake", keywords: ["snow", "cold", "winter"] },
    { emoji: "⚡", name: "lightning", keywords: ["lightning", "thunder", "bolt"] },
    { emoji: "🌊", name: "wave", keywords: ["wave", "ocean", "water"] },
    { emoji: "☀️", name: "sun", keywords: ["sun", "sunny", "bright"] },
  ],
  "Food & Drink": [
    { emoji: "🍎", name: "apple", keywords: ["apple", "fruit"] },
    { emoji: "🍌", name: "banana", keywords: ["banana", "fruit"] },
    { emoji: "🍊", name: "orange", keywords: ["orange", "fruit", "citrus"] },
    { emoji: "🍇", name: "grapes", keywords: ["grapes", "fruit", "wine"] },
    { emoji: "🍓", name: "strawberry", keywords: ["strawberry", "fruit", "berry"] },
    { emoji: "🍒", name: "cherries", keywords: ["cherry", "fruit"] },
    { emoji: "🍕", name: "pizza", keywords: ["pizza", "food", "slice"] },
    { emoji: "🍔", name: "hamburger", keywords: ["burger", "hamburger", "food"] },
    { emoji: "🌮", name: "taco", keywords: ["taco", "mexican", "food"] },
    { emoji: "🍣", name: "sushi", keywords: ["sushi", "japanese", "food"] },
    { emoji: "🍜", name: "noodles", keywords: ["noodle", "ramen", "soup"] },
    { emoji: "🍝", name: "spaghetti", keywords: ["pasta", "spaghetti", "italian"] },
    { emoji: "🎂", name: "birthday cake", keywords: ["cake", "birthday", "celebrate"] },
    { emoji: "🍰", name: "cake", keywords: ["cake", "dessert", "slice"] },
    { emoji: "🍩", name: "donut", keywords: ["donut", "dessert", "sweet"] },
    { emoji: "🍪", name: "cookie", keywords: ["cookie", "biscuit", "bake"] },
    { emoji: "☕", name: "coffee", keywords: ["coffee", "caffeine", "morning"] },
    { emoji: "🍵", name: "tea", keywords: ["tea", "green", "matcha"] },
    { emoji: "🧃", name: "juice box", keywords: ["juice", "drink", "box"] },
    { emoji: "🍺", name: "beer", keywords: ["beer", "drink", "alcohol"] },
    { emoji: "🍷", name: "wine", keywords: ["wine", "glass", "alcohol"] },
    { emoji: "🥤", name: "cup with straw", keywords: ["cup", "straw", "drink"] },
    { emoji: "🧀", name: "cheese", keywords: ["cheese", "dairy"] },
    { emoji: "🥚", name: "egg", keywords: ["egg", "breakfast"] },
    { emoji: "🥗", name: "salad", keywords: ["salad", "healthy", "green"] },
    { emoji: "🍿", name: "popcorn", keywords: ["popcorn", "movie", "snack"] },
    { emoji: "🍫", name: "chocolate", keywords: ["chocolate", "candy", "sweet"] },
    { emoji: "🍬", name: "candy", keywords: ["candy", "sweet", "sugar"] },
    { emoji: "🍯", name: "honey", keywords: ["honey", "sweet", "bee"] },
    { emoji: "🧂", name: "salt", keywords: ["salt", "seasoning"] },
    { emoji: "🥩", name: "meat", keywords: ["meat", "steak", "food"] },
    { emoji: "🍅", name: "tomato", keywords: ["tomato", "vegetable"] },
    { emoji: "🥕", name: "carrot", keywords: ["carrot", "vegetable"] },
    { emoji: "🌽", name: "corn", keywords: ["corn", "maize"] },
    { emoji: "🥑", name: "avocado", keywords: ["avocado", "healthy", "green"] },
    { emoji: "🍉", name: "watermelon", keywords: ["watermelon", "fruit", "summer"] },
    { emoji: "🍊", name: "tangerine", keywords: ["tangerine", "citrus"] },
  ],
  Activities: [
    { emoji: "⚽", name: "soccer", keywords: ["soccer", "football", "sports"] },
    { emoji: "🏀", name: "basketball", keywords: ["basketball", "sports"] },
    { emoji: "🏈", name: "football", keywords: ["football", "american", "sports"] },
    { emoji: "⚾", name: "baseball", keywords: ["baseball", "sports"] },
    { emoji: "🎾", name: "tennis", keywords: ["tennis", "sports", "racket"] },
    { emoji: "🎮", name: "game controller", keywords: ["game", "gaming", "controller"] },
    { emoji: "🎲", name: "dice", keywords: ["dice", "game", "random"] },
    { emoji: "♟️", name: "chess pawn", keywords: ["chess", "game", "strategy"] },
    { emoji: "🎯", name: "target", keywords: ["target", "goal", "aim"] },
    { emoji: "🎪", name: "circus", keywords: ["circus", "tent", "show"] },
    { emoji: "🎨", name: "art", keywords: ["art", "paint", "palette", "creative"] },
    { emoji: "🎬", name: "clapper", keywords: ["movie", "film", "cinema"] },
    { emoji: "🎤", name: "microphone", keywords: ["mic", "sing", "music"] },
    { emoji: "🎧", name: "headphones", keywords: ["headphones", "music", "audio"] },
    { emoji: "🎵", name: "music note", keywords: ["music", "note", "song"] },
    { emoji: "🎹", name: "musical keyboard", keywords: ["piano", "keyboard", "music"] },
    { emoji: "🎸", name: "guitar", keywords: ["guitar", "music", "rock"] },
    { emoji: "🥁", name: "drum", keywords: ["drum", "music", "beat"] },
    { emoji: "📚", name: "books", keywords: ["books", "read", "study", "library"] },
    { emoji: "✏️", name: "pencil", keywords: ["pencil", "write", "draw"] },
    { emoji: "🖌️", name: "paintbrush", keywords: ["paint", "brush", "art"] },
    { emoji: "Running", name: "person running", keywords: ["run", "exercise", "jog"] },
    { emoji: "🏋️", name: "weightlifting", keywords: ["weight", "lift", "gym", "exercise"] },
    { emoji: "🏊", name: "swimming", keywords: ["swim", "pool", "water"] },
    { emoji: "⛷️", name: "skiing", keywords: ["ski", "winter", "snow"] },
    { emoji: "🏄", name: "surfing", keywords: ["surf", "wave", "ocean"] },
    { emoji: "🚴", name: "biking", keywords: ["bike", "cycle", "ride"] },
    { emoji: "🧩", name: "puzzle", keywords: ["puzzle", "jigsaw", "piece"] },
    { emoji: "🎳", name: "bowling", keywords: ["bowling", "sports", "pins"] },
    { emoji: "🎰", name: "slot machine", keywords: ["slot", "casino", "game"] },
    { emoji: "🚀", name: "rocket", keywords: ["rocket", "launch", "space"] },
    { emoji: "🎭", name: "theater", keywords: ["theater", "drama", "masks"] },
    { emoji: "🏆", name: "trophy", keywords: ["trophy", "win", "champion", "award"] },
    { emoji: "🥇", name: "gold medal", keywords: ["gold", "medal", "first", "winner"] },
    { emoji: "🥈", name: "silver medal", keywords: ["silver", "medal", "second"] },
    { emoji: "🥉", name: "bronze medal", keywords: ["bronze", "medal", "third"] },
    { emoji: "🎪", name: "tent", keywords: ["tent", "camping"] },
  ],
  Travel: [
    { emoji: "✈️", name: "airplane", keywords: ["plane", "fly", "travel", "airport"] },
    { emoji: "🚗", name: "car", keywords: ["car", "drive", "vehicle"] },
    { emoji: "🚌", name: "bus", keywords: ["bus", "transport"] },
    { emoji: "🚂", name: "train", keywords: ["train", "rail", "transport"] },
    { emoji: "🚢", name: "ship", keywords: ["ship", "boat", "cruise"] },
    { emoji: "🏠", name: "house", keywords: ["house", "home"] },
    { emoji: "🏢", name: "office", keywords: ["office", "building", "work"] },
    { emoji: "🏫", name: "school", keywords: ["school", "education", "university"] },
    { emoji: "🏥", name: "hospital", keywords: ["hospital", "health", "doctor"] },
    { emoji: "🏨", name: "hotel", keywords: ["hotel", "accommodation", "stay"] },
    { emoji: "⛰️", name: "mountain", keywords: ["mountain", "nature", "hike"] },
    { emoji: "🏖️", name: "beach", keywords: ["beach", "sand", "ocean", "vacation"] },
    { emoji: "🏝️", name: "island", keywords: ["island", "tropical", "paradise"] },
    { emoji: "🏯", name: "castle", keywords: ["castle", "japan", "palace"] },
    { emoji: "🗽", name: "statue of liberty", keywords: ["liberty", "new york", "landmark"] },
    { emoji: "🗼", name: "tower", keywords: ["tower", "eiffel", "paris"] },
    { emoji: "⛪", name: "church", keywords: ["church", "religion", "worship"] },
    { emoji: "🕌", name: "mosque", keywords: ["mosque", "islam", "worship"] },
    { emoji: "🗺️", name: "map", keywords: ["map", "navigation", "location"] },
    { emoji: "🧭", name: "compass", keywords: ["compass", "navigate", "direction"] },
    { emoji: "👜", name: "bag", keywords: ["bag", "luggage", "travel"] },
    { emoji: "🎒", name: "backpack", keywords: ["backpack", "travel", "hike"] },
    { emoji: "🛂", name: "passport", keywords: ["passport", "travel", "border"] },
    { emoji: "🎫", name: "ticket", keywords: ["ticket", "event", "travel"] },
    { emoji: "🌍", name: "globe", keywords: ["globe", "world", "earth"] },
    { emoji: "🌃", name: "night city", keywords: ["city", "night", "skyline"] },
    { emoji: "🌅", name: "sunrise", keywords: ["sunrise", "morning", "dawn"] },
    { emoji: "🌇", name: "sunset", keywords: ["sunset", "evening", "dusk"] },
    { emoji: "⭐", name: "star", keywords: ["star", "night", "sky"] },
    { emoji: "🌙", name: "crescent moon", keywords: ["moon", "night", "crescent"] },
    { emoji: "🌤️", name: "sun behind cloud", keywords: ["partly cloudy", "weather"] },
    { emoji: "❄️", name: "snowflake", keywords: ["snow", "winter", "cold"] },
    { emoji: "☔", name: "umbrella rain", keywords: ["rain", "umbrella", "wet"] },
    { emoji: "🌈", name: "rainbow", keywords: ["rainbow", "colors", "weather"] },
    { emoji: "🏔️", name: "snow mountain", keywords: ["mountain", "snow", "peak"] },
  ],
  Objects: [
    { emoji: "📝", name: "memo", keywords: ["memo", "note", "write", "pencil"] },
    { emoji: "📌", name: "pushpin", keywords: ["pin", "pushpin", "mark"] },
    { emoji: "📎", name: "paperclip", keywords: ["clip", "attach", "paperclip"] },
    { emoji: "✏️", name: "pencil", keywords: ["pencil", "write", "draw"] },
    { emoji: "🖊️", name: "pen", keywords: ["pen", "write"] },
    { emoji: "📁", name: "folder", keywords: ["folder", "directory"] },
    { emoji: "📂", name: "open folder", keywords: ["folder", "open", "directory"] },
    { emoji: "📄", name: "page", keywords: ["page", "document", "paper"] },
    { emoji: "📋", name: "clipboard", keywords: ["clipboard", "copy", "paste"] },
    { emoji: "📊", name: "chart", keywords: ["chart", "bar", "graph", "data"] },
    { emoji: "💡", name: "light bulb", keywords: ["idea", "light", "bulb", "think"] },
    { emoji: "🔑", name: "key", keywords: ["key", "lock", "password"] },
    { emoji: "🔒", name: "lock", keywords: ["lock", "secure", "private"] },
    { emoji: "💻", name: "laptop", keywords: ["laptop", "computer", "code"] },
    { emoji: "📱", name: "phone", keywords: ["phone", "mobile", "cell"] },
    { emoji: "📧", name: "email", keywords: ["email", "mail", "message"] },
    { emoji: "💬", name: "speech bubble", keywords: ["chat", "message", "talk"] },
    { emoji: "🔗", name: "link", keywords: ["link", "url", "chain"] },
    { emoji: "🖼️", name: "frame", keywords: ["frame", "picture", "photo"] },
    { emoji: "📷", name: "camera", keywords: ["camera", "photo", "picture"] },
    { emoji: "🔨", name: "hammer", keywords: ["hammer", "tool", "build"] },
    { emoji: "🔧", name: "wrench", keywords: ["wrench", "tool", "fix"] },
    { emoji: "⚙️", name: "gear", keywords: ["gear", "settings", "config"] },
    { emoji: "🔋", name: "battery", keywords: ["battery", "power", "charge"] },
    { emoji: "💰", name: "money bag", keywords: ["money", "cash", "dollar"] },
    { emoji: "💳", name: "credit card", keywords: ["card", "credit", "payment"] },
    { emoji: "💎", name: "gem", keywords: ["gem", "diamond", "jewel"] },
    { emoji: "🎁", name: "gift", keywords: ["gift", "present", "birthday"] },
    { emoji: "🔔", name: "bell", keywords: ["bell", "notification", "alert"] },
    { emoji: "📅", name: "calendar", keywords: ["calendar", "date", "schedule"] },
    { emoji: "⏰", name: "alarm", keywords: ["alarm", "clock", "time", "wake"] },
    { emoji: "📣", name: "megaphone", keywords: ["megaphone", "announce", "loud"] },
    { emoji: "💡", name: "bulb", keywords: ["idea", "light", "think"] },
    { emoji: "🧲", name: "magnet", keywords: ["magnet", "attract"] },
    { emoji: "🏷️", name: "label", keywords: ["label", "tag"] },
    { emoji: "🛒", name: "cart", keywords: ["cart", "shopping", "buy"] },
    { emoji: "📦", name: "package", keywords: ["package", "box", "delivery"] },
  ],
  Symbols: [
    { emoji: "✅", name: "check mark", keywords: ["check", "done", "success", "yes"] },
    { emoji: "❌", name: "cross mark", keywords: ["cross", "wrong", "no", "fail"] },
    { emoji: "⭕", name: "hollow circle", keywords: ["circle", "zero", "empty"] },
    { emoji: "💯", name: "hundred", keywords: ["100", "hundred", "perfect", "score"] },
    { emoji: "⚡", name: "lightning", keywords: ["lightning", "fast", "energy", "zap"] },
    { emoji: "💎", name: "gem", keywords: ["gem", "diamond", "premium"] },
    { emoji: "🎯", name: "target", keywords: ["target", "goal", "aim", "bullseye"] },
    { emoji: "🏆", name: "trophy", keywords: ["trophy", "win", "champion", "award"] },
    { emoji: "⏰", name: "alarm", keywords: ["alarm", "clock", "time"] },
    { emoji: "📌", name: "pin", keywords: ["pin", "pushpin", "mark"] },
    { emoji: "⚙️", name: "gear", keywords: ["gear", "settings", "config"] },
    { emoji: "🔄", name: "repeat", keywords: ["repeat", "cycle", "refresh", "sync"] },
    { emoji: "➕", name: "plus", keywords: ["plus", "add", "new"] },
    { emoji: "➖", name: "minus", keywords: ["minus", "subtract"] },
    { emoji: "✖️", name: "multiply", keywords: ["multiply", "times"] },
    { emoji: "➗", name: "divide", keywords: ["divide"] },
    { emoji: "🆕", name: "new", keywords: ["new", "fresh"] },
    { emoji: "🆗", name: "ok", keywords: ["ok", "okay"] },
    { emoji: "⚠️", name: "warning", keywords: ["warning", "caution", "alert"] },
    { emoji: "🚫", name: "prohibited", keywords: ["prohibited", "no", "forbidden"] },
    { emoji: "♻️", name: "recycle", keywords: ["recycle", "green", "environment"] },
    { emoji: "⚛️", name: "atom", keywords: ["atom", "science", "physics"] },
    { emoji: "✨", name: "sparkles", keywords: ["sparkle", "shine", "magic", "new"] },
    { emoji: "🌟", name: "glowing star", keywords: ["star", "glow", "shine"] },
    { emoji: "💫", name: "dizzy star", keywords: ["star", "dizzy", "magic"] },
    { emoji: "❤️", name: "red heart", keywords: ["heart", "love", "red"] },
    { emoji: "💜", name: "purple heart", keywords: ["heart", "love", "purple"] },
    { emoji: "💚", name: "green heart", keywords: ["heart", "love", "green"] },
    { emoji: "💛", name: "yellow heart", keywords: ["heart", "love", "yellow"] },
    { emoji: "🧡", name: "orange heart", keywords: ["heart", "love", "orange"] },
    { emoji: "🖤", name: "black heart", keywords: ["heart", "love", "black"] },
    { emoji: "🤍", name: "white heart", keywords: ["heart", "love", "white"] },
    { emoji: "💔", name: "broken heart", keywords: ["heart", "broken", "sad"] },
    { emoji: "💕", name: "two hearts", keywords: ["hearts", "love"] },
    { emoji: "🔥", name: "fire", keywords: ["fire", "hot", "trending", "lit"] },
    { emoji: "💯", name: "100", keywords: ["100", "perfect", "century"] },
    { emoji: "〽️", name: "part alternation", keywords: ["section", "part"] },
    { emoji: "⚠️", name: "warning", keywords: ["warning", "alert"] },
    { emoji: "💮", name: "white flower", keywords: ["flower", "white"] },
  ],
};

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  "Smileys & People": <SmileIcon className="h-3 w-3" />,
  "Animals & Nature": <CatIcon className="h-3 w-3" />,
  "Food & Drink": <UtensilsIcon className="h-3 w-3" />,
  Activities: <TreePineIcon className="h-3 w-3" />,
  Travel: <PlaneIcon className="h-3 w-3" />,
  Objects: <BriefcaseIcon className="h-3 w-3" />,
  Symbols: <HashIcon className="h-3 w-3" />,
};

const RECENT_KEY = "collabmd-recent-emojis";
const MAX_RECENT = 12;

function getRecentEmojis(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
  } catch {
    return [];
  }
}

function addRecentEmoji(emoji: string) {
  try {
    const recent = getRecentEmojis().filter((e) => e !== emoji);
    recent.unshift(emoji);
    localStorage.setItem(RECENT_KEY, JSON.stringify(recent.slice(0, MAX_RECENT)));
  } catch {
    // ignore
  }
}

const CATEGORIES = Object.keys(EMOJI_MAP);

interface EmojiPickerProps {
  onInsertEmoji: (emoji: string) => void;
}

export default function EmojiPicker({ onInsertEmoji }: EmojiPickerProps) {
  const [open, setOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState(CATEGORIES[0]);
  const [search, setSearch] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus search input when popover opens
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  // Reset state when popover closes
  const handleOpenChange = useCallback((newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      setSearch("");
      setActiveCategory(CATEGORIES[0]);
    }
  }, []);

  const recentEmojis = useMemo(() => getRecentEmojis(), [open]);

  // Filter emojis by search across name and keywords
  const filteredEmojis = useMemo(() => {
    if (!search.trim()) return EMOJI_MAP[activeCategory] || [];
    const lower = search.toLowerCase();
    return Object.values(EMOJI_MAP)
      .flat()
      .filter(
        (e) =>
          e.name.includes(lower) ||
          e.keywords.some((k) => k.includes(lower)) ||
          e.emoji.includes(search)
      );
  }, [search, activeCategory]);

  const handleEmojiClick = useCallback(
    (emoji: string) => {
      onInsertEmoji(emoji);
      addRecentEmoji(emoji);
      setOpen(false);
    },
    [onInsertEmoji]
  );

  // Expose open state for command palette and keyboard shortcut
  React.useEffect(() => {
    (EmojiPicker as any).__open = () => setOpen(true);
  }, []);

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:bg-accent hover:text-foreground transition-all duration-150">
              <SmileIcon className="h-3.5 w-3.5" />
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="text-xs">
          Insert Emoji
          <kbd className="ml-1 text-[10px] font-mono bg-muted px-1 py-0.5 rounded">
            Ctrl+E
          </kbd>
        </TooltipContent>
      </Tooltip>

      <PopoverContent className="w-80 p-0 shadow-lg border-border/60" side="bottom" align="start">
        {/* Search */}
        <div className="p-2.5 border-b border-border/50">
          <div className="relative">
            <SearchIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              ref={inputRef}
              placeholder="Search emojis... (e.g. smile, heart, cat)"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-8 text-sm bg-muted/40 focus:bg-background transition-colors"
            />
          </div>
        </div>

        {/* Category tabs */}
        {!search.trim() && (
          <div className="flex items-center gap-0.5 px-2 py-1.5 border-b border-border/50 overflow-x-auto scrollbar-none"
            style={{ scrollbarWidth: "none" }}
          >
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                className={cn(
                  "flex items-center gap-1 px-2 py-1 text-[11px] rounded-md whitespace-nowrap transition-all duration-150 shrink-0",
                  activeCategory === cat
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-medium shadow-sm"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                )}
                onClick={() => setActiveCategory(cat)}
              >
                {CATEGORY_ICONS[cat]}
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* Emoji grid */}
        <div className="h-56 overflow-y-auto p-2 scrollbar-thin">
          {/* Recent emojis section */}
          {!search.trim() && activeCategory === CATEGORIES[0] && recentEmojis.length > 0 && (
            <div className="mb-2">
              <div className="flex items-center gap-1 text-[10px] text-muted-foreground uppercase tracking-wider mb-1.5 px-1 font-medium">
                <ClockIcon className="h-3 w-3" />
                Recent
              </div>
              <div className="grid grid-cols-8 gap-0.5">
                {recentEmojis.map((emoji) => (
                  <button
                    key={`recent-${emoji}`}
                    className="h-8 w-full flex items-center justify-center rounded-md hover:bg-accent/80 text-base transition-all duration-100 hover:scale-110 active:scale-95"
                    onClick={() => handleEmojiClick(emoji)}
                    title={emoji}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
              <div className="border-t border-border/40 my-2" />
            </div>
          )}

          {/* Category emojis */}
          <div className="grid grid-cols-8 gap-0.5">
            {filteredEmojis.map(({ emoji, name }) => (
              <button
                key={`${emoji}-${name}`}
                className="h-8 w-full flex items-center justify-center rounded-md hover:bg-accent/80 text-base transition-all duration-100 hover:scale-110 active:scale-95"
                onClick={() => handleEmojiClick(emoji)}
                title={name}
              >
                {emoji}
              </button>
            ))}
          </div>

          {filteredEmojis.length === 0 && (
            <div className="flex flex-col items-center py-8 text-muted-foreground">
              <SearchIcon className="h-6 w-6 mb-2 opacity-40" />
              <span className="text-xs">No emojis found for &ldquo;{search}&rdquo;</span>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
