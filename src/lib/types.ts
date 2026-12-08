export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  accentColor: string;
  sortOrder: number;
  createdAt: string;
}

export interface Album {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  coverPhotoId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PhotoItem {
  id: string;
  title: string;
  caption: string;
  storageKey: string;
  mimeType: string;
  width: number;
  height: number;
  sizeBytes: number;
  albumId: string;
  categoryId: string;
  sourcePdfId: string | null;
  sourcePages: number[];
  tags: string[];
  isFeatured: boolean;
  createdAt: string;
}

export interface PdfDocumentItem {
  id: string;
  title: string;
  description: string;
  originalFilename: string;
  storageKey: string;
  sizeBytes: number;
  pageCount: number;
  extractedPhotoCount: number;
  extractedText: string;
  createdAt: string;
}

export interface SiteSettings {
  vaultTitle: string;
  vaultSubtitle: string;
  heroHeading: string;
  heroSubtitle: string;
  welcomeMessage: string;
  featuredPhotoIds: string[];
  updatedAt: string;
}

export interface VaultUser {
  username: string;
  passwordHash: string;
  sessionVersion: number;
  updatedAt: string;
}

export interface RevokedToken {
  jti: string;
  exp: number;
}

export interface VaultDatabase {
  version: number;
  user: VaultUser;
  revokedTokens: RevokedToken[];
  settings: SiteSettings;
  categories: Category[];
  albums: Album[];
  photos: PhotoItem[];
  pdfs: PdfDocumentItem[];
}

export interface SessionPayload {
  sub: string;
  role: "admin";
  sv: number;
  jti: string;
  iat: number;
  exp: number;
}
