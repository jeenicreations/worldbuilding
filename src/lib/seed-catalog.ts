import fs from "node:fs";
import path from "node:path";
import type {
  Album,
  Category,
  PdfDocumentItem,
  PhotoItem,
  SiteSettings,
} from "./types";

interface ManifestEntry {
  index: number;
  xref: number;
  name: string;
  filename: string;
  width: number;
  height: number;
  sizeBytes: number;
  sha256: string;
  pages: number[];
}

const PHOTO_METADATA_BY_PAGE: Record<
  number,
  { title: string; caption: string; tags: string[] }
> = {
  1: {
    title: "Birthday Celebration Duo",
    caption: "Standing together beside the custom birthday cake at the office.",
    tags: ["birthday", "abhiram", "friends", "cake", "office"],
  },
  2: {
    title: "Happy Birthday Abhiram Cake",
    caption: "Custom collage birthday cake reading 'Happy Birthday Abhiram'.",
    tags: ["birthday", "abhiram", "cake", "collage"],
  },
  3: {
    title: "Framed Memory Gift Reveal",
    caption: "Holding up the framed throwback photograph by the celebration table.",
    tags: ["birthday", "gift", "frame", "friends"],
  },
  4: {
    title: "Pre-Cutting Moments",
    caption: "Getting ready to cut the birthday cake together.",
    tags: ["birthday", "cake", "celebration"],
  },
  5: {
    title: "Framed Throwback Duo",
    caption: "Close-up of the framed street throwback photo.",
    tags: ["throwback", "framed", "duo", "memories"],
  },
  6: {
    title: "Lighting the Candles",
    caption: "Friends gathering around to light the birthday candles.",
    tags: ["birthday", "candles", "friends"],
  },
  7: {
    title: "Four Friends Office Portrait",
    caption: "Group portrait of the four friends together in the workspace.",
    tags: ["friends", "group", "office", "portrait"],
  },
  8: {
    title: "Showing Off the Sleeve",
    caption: "Sharing a laugh before unveiling the arm surprise.",
    tags: ["birthday", "friends", "laughing"],
  },
  9: {
    title: "Unveiling the Framed Photo",
    caption: "Pulling the framed throwback memory out of the gift bag.",
    tags: ["gift", "frame", "birthday"],
  },
  10: {
    title: "Street Throwback Portrait",
    caption: "Classic framed throwback shot outdoors with sunglasses.",
    tags: ["throwback", "sunglasses", "duo"],
  },
  11: {
    title: "Workspace Crew Selfie",
    caption: "Wide selfie with all four friends smiling together.",
    tags: ["selfie", "friends", "group"],
  },
  12: {
    title: "Birthday Cake Top View",
    caption: "Detailed view of the yellow and white frosted collage cake.",
    tags: ["cake", "birthday", "abhiram"],
  },
  13: {
    title: "Sharing the First Bite",
    caption: "Feeding cake during the office birthday celebration.",
    tags: ["birthday", "cake", "friends"],
  },
  14: {
    title: "Abhiram Collage Cake Close-Up",
    caption: "Upright portrait of the Happy Birthday Abhiram cake.",
    tags: ["cake", "abhiram", "birthday"],
  },
  15: {
    title: "Abhi (アビ) Arm Mark Moment",
    caption: "Pointing proudly to the Japanese katakana 'アビ' (Abhi) mark.",
    tags: ["abhi", "birthday", "friends", "special"],
  },
  16: {
    title: "Squad Standing Portrait",
    caption: "Four friends standing shoulder to shoulder in the office.",
    tags: ["squad", "friends", "portrait"],
  },
  17: {
    title: "Lounge Selfie Angle",
    caption: "Group selfie in the lounge area.",
    tags: ["selfie", "lounge", "friends"],
  },
  18: {
    title: "Office Hallway Group",
    caption: "Group portrait under the warm office lights.",
    tags: ["group", "office", "friends"],
  },
  19: {
    title: "Happy Crew Selfie",
    caption: "Candid group selfie with big smiles.",
    tags: ["selfie", "candid", "friends"],
  },
  20: {
    title: "Katakana 'アビ' Close-Up",
    caption: "Smiling while showing the 'アビ' mark on the arm.",
    tags: ["abhi", "closeup", "memories"],
  },
  21: {
    title: "Capturing the Moment",
    caption: "Recording the celebration through a smartphone viewfinder.",
    tags: ["behind-the-scenes", "birthday", "phone"],
  },
  22: {
    title: "Two Friends by Wall Art",
    caption: "Smiling portrait in front of the framed motivational posters.",
    tags: ["friends", "duo", "portrait"],
  },
  23: {
    title: "Evening Lounge Selfie",
    caption: "Another candid shot with the crew in the lounge.",
    tags: ["selfie", "crew", "friends"],
  },
  24: {
    title: "Cutting the Birthday Cake",
    caption: "Slicing into the Happy Birthday Abhiram cake.",
    tags: ["birthday", "cake-cutting", "abhiram"],
  },
  25: {
    title: "Joyful Conversation",
    caption: "Laughing together right behind the cake table.",
    tags: ["birthday", "laughter", "duo"],
  },
  26: {
    title: "Minimal Swirl Vault Frame",
    caption: "Dark monochrome spiral artwork frame from the memory archive.",
    tags: ["art", "minimal", "dark"],
  },
  27: {
    title: "Sweet Cake Bite",
    caption: "Sharing a birthday cake bite with the little one.",
    tags: ["birthday", "cake", "family"],
  },
  28: {
    title: "Cake Smash & Smiles",
    caption: "Playful cake frosting moment after the celebration.",
    tags: ["birthday", "fun", "frosting"],
  },
  29: {
    title: "Plaid Shirt Portrait",
    caption: "Indoor casual portrait in a blue plaid shirt.",
    tags: ["portrait", "casual"],
  },
  30: {
    title: "Fresh Coconut Break",
    caption: "Sipping fresh green coconut water under the trees.",
    tags: ["coconut", "outdoors", "trip"],
  },
  82: {
    title: "Classroom Christmas Celebration",
    caption: "School classroom group photo in front of the Merry Christmas chalkboard.",
    tags: ["school", "christmas", "classmates", "memories"],
  },
  83: {
    title: "S.V.R. High School Farewell Stage",
    caption: "Students and teachers gathered on stage for Farewell Day at S.V.R. High School, Darsi.",
    tags: ["school", "farewell", "svr-high-school", "darsi"],
  },
  84: {
    title: "Farewell Day Full Stage Panorama",
    caption: "Full stage group portrait with faculty and classmates on Farewell Day.",
    tags: ["school", "farewell", "teachers", "classmates"],
  },
  85: {
    title: "Farewell Night Group Celebration",
    caption: "Evening stage memory with the graduating batch at S.V.R. High School.",
    tags: ["school", "farewell", "night", "group"],
  },
  86: {
    title: "Seedance 2.0 Graphic",
    caption: "Saved Seedance 2.0 studio reference graphic from the archive.",
    tags: ["studio", "graphic", "reference"],
  },
  87: {
    title: "Click Tools Community — Happy Raksha Bandhan",
    caption: "Click Tools Community festive Raksha Bandhan greeting poster.",
    tags: ["poster", "raksha-bandhan", "click-tools", "community"],
  },
  88: {
    title: "Studio Tools Showcase",
    caption: "AI Studio Tools visual showcase card.",
    tags: ["studio-tools", "ai", "graphic"],
  },
  89: {
    title: "Studio Tools Icon Strip",
    caption: "Horizontal AI Studio Tools icon banner.",
    tags: ["studio-tools", "icons", "graphic"],
  },
  90: {
    title: "Throwback Alleyway Duo (Framed)",
    caption: "Archival print of the throwback duo photo.",
    tags: ["throwback", "duo", "archive"],
  },
  91: {
    title: "Phone Frame Celebration Capture",
    caption: "Alternate frame capturing the birthday arm reveal.",
    tags: ["birthday", "behind-the-scenes"],
  },
  93: {
    title: "Farewell Day Faculty & Students",
    caption: "Complete Farewell Day stage portrait at S.V.R. High School.",
    tags: ["school", "farewell", "svr-high-school"],
  },
  94: {
    title: "Classroom Celebration Angle Two",
    caption: "Alternate angle of the classroom Merry Christmas gathering.",
    tags: ["school", "classroom", "christmas"],
  },
  98: {
    title: "S.V.R. High School Darsi Banner",
    caption: "S.V.R. High School, Darsi-523247, Prakasam(Dt) official stage banner.",
    tags: ["school", "banner", "darsi", "svr-high-school"],
  },
};

function classifyPage(page: number): {
  categoryId: string;
  albumId: string;
  title: string;
  caption: string;
  tags: string[];
} {
  const custom = PHOTO_METADATA_BY_PAGE[page];

  if (page >= 1 && page <= 28) {
    return {
      categoryId: "cat-birthday",
      albumId: "alb-birthday",
      title: custom?.title ?? `Birthday Memory #${page}`,
      caption:
        custom?.caption ??
        `Birthday celebration photograph extracted from PDF page ${page}.`,
      tags: custom?.tags ?? ["birthday", "abhiram", "celebration"],
    };
  }

  if (page >= 29 && page <= 81) {
    const isRocks = page >= 58 && page <= 68;
    const isBoats = page >= 70 && page <= 72;
    const isSelfie = page === 69 || page === 73 || page === 74 || page === 75;
    let defaultTitle = `Coastal Beach Moment #${page - 28}`;
    let defaultCaption = `Seaside walk and portrait along the shore (PDF page ${page}).`;
    const defaultTags = ["beach", "coast", "trip", "ocean"];

    if (isRocks) {
      defaultTitle = `Rocky Coastline & Waves #${page - 57}`;
      defaultCaption = `Standing along the coastal rocks beside the crashing waves (PDF page ${page}).`;
      defaultTags.push("rocks", "waves");
    } else if (isBoats) {
      defaultTitle = `Coastal Hills & Boats #${page - 69}`;
      defaultCaption = `Beachfront portrait with coastal hills and boats behind (PDF page ${page}).`;
      defaultTags.push("hills", "boats");
    } else if (isSelfie) {
      defaultTitle = `Seaside Selfie #${page}`;
      defaultCaption = `Sunny beach selfie by the shoreline (PDF page ${page}).`;
      defaultTags.push("selfie", "duo");
    }

    return {
      categoryId: "cat-beach",
      albumId: "alb-beach",
      title: custom?.title ?? defaultTitle,
      caption: custom?.caption ?? defaultCaption,
      tags: custom?.tags ?? defaultTags,
    };
  }

  if ((page >= 82 && page <= 85) || page >= 92) {
    return {
      categoryId: "cat-school",
      albumId: "alb-school",
      title: custom?.title ?? `S.V.R. High School Memory (Page ${page})`,
      caption:
        custom?.caption ??
        `School celebration and Farewell Day photograph (PDF page ${page}).`,
      tags: custom?.tags ?? ["school", "svr-high-school", "farewell"],
    };
  }

  if (page === 90) {
    return {
      categoryId: "cat-birthday",
      albumId: "alb-birthday",
      title: custom?.title ?? "Throwback Alleyway Duo",
      caption: custom?.caption ?? "Archival throwback portrait.",
      tags: custom?.tags ?? ["throwback", "duo"],
    };
  }

  if (page === 91) {
    return {
      categoryId: "cat-birthday",
      albumId: "alb-birthday",
      title: custom?.title ?? "Birthday Celebration Frame",
      caption: custom?.caption ?? "Behind-the-scenes birthday video capture.",
      tags: custom?.tags ?? ["birthday", "celebration"],
    };
  }

  return {
    categoryId: "cat-documents",
    albumId: "alb-graphics",
    title: custom?.title ?? `Archive Graphic (Page ${page})`,
    caption:
      custom?.caption ??
      `Graphic and community poster preserved from PDF page ${page}.`,
    tags: custom?.tags ?? ["graphic", "document", "archive"],
  };
}

export function buildInitialSeedData(): {
  settings: SiteSettings;
  categories: Category[];
  albums: Album[];
  photos: PhotoItem[];
  pdfs: PdfDocumentItem[];
} {
  const now = new Date().toISOString();
  const manifestPath = path.resolve(
    process.cwd(),
    ".vault-data",
    "extracted-manifest.json"
  );
  const pdfFilePath = path.resolve(
    process.cwd(),
    ".vault-data",
    "storage",
    "pdfs",
    "memories-personal-archive.pdf"
  );

  let manifest: ManifestEntry[] = [];
  if (fs.existsSync(manifestPath)) {
    manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as ManifestEntry[];
  }

  let pdfSize = 9006167;
  if (fs.existsSync(pdfFilePath)) {
    pdfSize = fs.statSync(pdfFilePath).size;
  }

  const categories: Category[] = [
    {
      id: "cat-birthday",
      name: "Birthday & Celebrations",
      slug: "birthday-celebrations",
      description:
        "Abhiram's birthday cake cutting, framed gift reveal, and office crew celebrations.",
      accentColor: "#a855f7",
      sortOrder: 1,
      createdAt: now,
    },
    {
      id: "cat-beach",
      name: "Beach & Coastal",
      slug: "beach-coastal",
      description:
        "Sunlit shoreline portraits, rocky coast waves, coastal hills, and beach selfies.",
      accentColor: "#c084fc",
      sortOrder: 2,
      createdAt: now,
    },
    {
      id: "cat-school",
      name: "School & Farewell",
      slug: "school-farewell",
      description:
        "S.V.R. High School Darsi Farewell Day stage portraits and classroom memories.",
      accentColor: "#8b5cf6",
      sortOrder: 3,
      createdAt: now,
    },
    {
      id: "cat-documents",
      name: "Documents & Graphics",
      slug: "documents-graphics",
      description:
        "Saved community posters, studio graphics, and digital visual keepsakes.",
      accentColor: "#e879f9",
      sortOrder: 4,
      createdAt: now,
    },
  ];

  const albums: Album[] = [
    {
      id: "alb-birthday",
      name: "Abhiram's Birthday Vault",
      description:
        "Custom collage cake, framed throwback gift, 'アビ' moment, and office celebration.",
      categoryId: "cat-birthday",
      coverPhotoId: "photo-001",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "alb-beach",
      name: "Coastal Horizon & Beach Walk",
      description:
        "Golden morning walks along the sandy shoreline and rocky coastline.",
      categoryId: "cat-beach",
      coverPhotoId: "photo-049",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "alb-school",
      name: "S.V.R. High School & Farewell Day",
      description:
        "Farewell Day memories with classmates and teachers at S.V.R. High School, Darsi.",
      categoryId: "cat-school",
      coverPhotoId: "photo-083",
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "alb-graphics",
      name: "Studio Graphics & Posters",
      description:
        "Click Tools Community Raksha Bandhan poster and creative studio graphics.",
      categoryId: "cat-documents",
      coverPhotoId: "photo-087",
      createdAt: now,
      updatedAt: now,
    },
  ];

  const featuredSet = new Set([1, 7, 15, 22, 49, 57, 63, 74, 83]);

  const photos: PhotoItem[] = manifest.map((entry) => {
    const primaryPage = entry.pages[0] ?? entry.index;
    const meta = classifyPage(primaryPage);
    const id = `photo-${String(entry.index).padStart(3, "0")}`;
    return {
      id,
      title: meta.title,
      caption: meta.caption,
      storageKey: `photos/${entry.filename}`,
      mimeType: "image/jpeg",
      width: entry.width,
      height: entry.height,
      sizeBytes: entry.sizeBytes,
      albumId: meta.albumId,
      categoryId: meta.categoryId,
      sourcePdfId: "pdf-memories-master",
      sourcePages: entry.pages,
      tags: meta.tags,
      isFeatured: featuredSet.has(primaryPage),
      createdAt: now,
    };
  });

  const featuredPhotoIds = photos
    .filter((p) => p.isFeatured)
    .map((p) => p.id);

  const pdfExists = fs.existsSync(pdfFilePath);
  const pdfs: PdfDocumentItem[] = pdfExists
    ? [
        {
          id: "pdf-memories-master",
          title: "Personal Memories Master Archive",
          description:
            "Complete 99-page original personal memory PDF containing 94 unique high-resolution photographs across birthday celebrations, beach trips, S.V.R. High School Farewell Day, and saved posters.",
          originalFilename: "personal-memories-archive.pdf",
          storageKey: "pdfs/memories-personal-archive.pdf",
          sizeBytes: pdfSize,
          pageCount: 99,
          extractedPhotoCount: photos.length,
          extractedText:
            "99-page visual archive (no embedded OCR text layer). Visible banner & poster text preserved across pages: 'Happy Birthday Abhiram' (Pages 2, 12, 14), 'アビ' arm mark (Pages 15, 20), 'S.V.R. HIGH SCHOOL, DARSI-523247, Prakasam(Dt) - Farewell Day' (Pages 83-85, 92-99), 'Merry Christmas' classroom board (Pages 82, 94, 97), 'Seedance 2.0' (Page 86), 'Click Tools Community - Happy Raksha Bandhan' (Page 87), 'Studio Tools - ChatGPT, Gemini, Flow by Google, Grok, HeyGen, Eleven Labs, KLING, Seedance, Higgsfield' (Pages 88-89).",
          createdAt: now,
        },
      ]
    : [];

  const settings: SiteSettings = {
    vaultTitle: "PRIVATE SPACE",
    vaultSubtitle: "Your Memories. Your World.",
    heroHeading: "WELCOME TO MY PRIVATE WORLD",
    heroSubtitle: "A Collection of Memories & Moments",
    welcomeMessage:
      "Every personal photograph, milestone, and private document—preserved inside your encrypted 3D digital vault.",
    featuredPhotoIds,
    updatedAt: now,
  };

  return { settings, categories, albums, photos, pdfs };
}
