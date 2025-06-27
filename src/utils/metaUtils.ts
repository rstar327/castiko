// utils/metaUtils.ts
export interface ProfileData {
    id: string;
    first_name: string | null;
    last_name: string | null;
    phone_number: string | null;
    height: string | null;
    location: string | null;
    screen_age_min: number | null;
    screen_age_max: number | null;
    skills: string[] | null;
    languages: string[] | null;
    education: string | null;
    introduction: string | null;
    introduction_video: string | null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    additional_videos: any[] | null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    social: any | null;
    is_profile_complete: boolean | null;
    is_profile_public: boolean | null;
    profile_image: string | null;
    photos: string[] | null;
    username: string | null;
    whatsapp_link: string | null;
    date_of_birth: string | null;
  }
  
  // Helper function to get the current domain
  const getCurrentDomain = (): string => {
    if (typeof window !== 'undefined') {
      return window.location.origin;
    }
    return 'https://castiko.com'; // Replace with your actual domain
  };
  
  // Helper function to ensure image URL is absolute
  const getAbsoluteImageUrl = (imageUrl: string | null): string => {
    if (!imageUrl) {
      return `${getCurrentDomain()}/logo-transparent.png`;
    }
    
    // If already absolute URL, return as is
    if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
      return imageUrl;
    }
    
    // If relative URL, make it absolute
    if (imageUrl.startsWith('/')) {
      return `${getCurrentDomain()}${imageUrl}`;
    }
    
    return `${getCurrentDomain()}/${imageUrl}`;
  };
  
  // Helper function to sanitize text for meta tags
  const sanitizeText = (text: string): string => {
    return text
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/&/g, '&amp;');
  };
  
  // Helper function to truncate text
  const truncateText = (text: string, maxLength: number): string => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength - 3) + '...';
  };
  
  // Main function to update meta tags
  export const updateMetaTags = (profile: ProfileData): void => {
    const fullName = `${profile.first_name || ''} ${profile.last_name || ''}`.trim();
    const title = `${fullName} - Actor Profile | Castiko`;
    const description = sanitizeText(
      truncateText(
        profile.introduction || `${fullName} - Professional actor profile on Castiko. View portfolio, photos, and contact information.`,
        160
      )
    );
    const image = getAbsoluteImageUrl(profile.profile_image);
    const url = window.location.href;
    const siteName = 'Castiko';
  
    // Update document title
    document.title = title;
  
    // Helper function to update or create meta tag
    const updateMetaTag = (
      selector: string,
      content: string,
      attribute: 'property' | 'name' = 'property'
    ): void => {
      let meta = document.querySelector(selector) as HTMLMetaElement;
      
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute(attribute, selector.replace(`meta[${attribute}="`, '').replace('"]', ''));
        document.head.appendChild(meta);
      }
      
      meta.setAttribute('content', content);
    };
  
    // Basic meta tags
    updateMetaTag('meta[name="description"]', description, 'name');
    updateMetaTag('meta[name="keywords"]', `${fullName}, actor, casting, portfolio, Castiko, ${profile.location || ''}`, 'name');
    updateMetaTag('meta[name="author"]', siteName, 'name');
  
    // Open Graph tags for Facebook, LinkedIn, Discord, etc.
    updateMetaTag('meta[property="og:title"]', sanitizeText(title));
    updateMetaTag('meta[property="og:description"]', description);
    updateMetaTag('meta[property="og:image"]', image);
    updateMetaTag('meta[property="og:image:secure_url"]', image);
    updateMetaTag('meta[property="og:url"]', url);
    updateMetaTag('meta[property="og:type"]', 'profile');
    updateMetaTag('meta[property="og:site_name"]', siteName);
    updateMetaTag('meta[property="og:locale"]', 'en_US');
  
    // Image specifications for better display
    updateMetaTag('meta[property="og:image:width"]', '1200');
    updateMetaTag('meta[property="og:image:height"]', '630');
    updateMetaTag('meta[property="og:image:alt"]', sanitizeText(`${fullName} - Actor Profile Photo`));
    updateMetaTag('meta[property="og:image:type"]', 'image/jpeg');
  
    // Twitter Card tags
    updateMetaTag('meta[name="twitter:card"]', 'summary_large_image', 'name');
    updateMetaTag('meta[name="twitter:site"]', '@Castiko', 'name');
    updateMetaTag('meta[name="twitter:creator"]', '@Castiko', 'name');
    updateMetaTag('meta[name="twitter:title"]', sanitizeText(title), 'name');
    updateMetaTag('meta[name="twitter:description"]', description, 'name');
    updateMetaTag('meta[name="twitter:image"]', image, 'name');
    updateMetaTag('meta[name="twitter:image:alt"]', sanitizeText(`${fullName} - Actor Profile Photo`), 'name');
  
    // Profile-specific Open Graph tags
    if (profile.first_name) {
      updateMetaTag('meta[property="profile:first_name"]', sanitizeText(profile.first_name));
    }
    if (profile.last_name) {
      updateMetaTag('meta[property="profile:last_name"]', sanitizeText(profile.last_name));
    }
    if (profile.username) {
      updateMetaTag('meta[property="profile:username"]', sanitizeText(profile.username));
    }
  
    // Additional meta tags for SEO
    updateMetaTag('meta[name="robots"]', 'index, follow', 'name');
    updateMetaTag('meta[name="googlebot"]', 'index, follow', 'name');
  
    // Canonical URL
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = url;
  
    console.log('Meta tags updated for:', fullName);
  };
  
  // Define interfaces for structured data
  interface SchemaOrganization {
    "@type": string;
    name: string;
    url: string;
  }
  
  interface SchemaAddress {
    "@type": string;
    addressLocality: string;
  }
  
  interface SchemaOccupation {
    "@type": string;
    name: string;
    skills: string;
  }
  
  interface SchemaPerson {
    "@context": string;
    "@type": string;
    name: string;
    description: string;
    image: string;
    url: string;
    jobTitle: string;
    worksFor: SchemaOrganization;
    givenName?: string;
    familyName?: string;
    address?: SchemaAddress;
    sameAs?: string[];
    hasOccupation?: SchemaOccupation;
  }
  
  // Function to add structured data (JSON-LD)
  export const addStructuredData = (profile: ProfileData): void => {
    const fullName = `${profile.first_name || ''} ${profile.last_name || ''}`.trim();
    const description = profile.introduction || `${fullName} - Professional actor profile`;
    const image = getAbsoluteImageUrl(profile.profile_image);
    const url = window.location.href;
  
    // Build structured data object with proper typing
    const structuredData: SchemaPerson = {
      "@context": "https://schema.org",
      "@type": "Person",
      "name": fullName,
      "description": description,
      "image": image,
      "url": url,
      "jobTitle": "Actor",
      "worksFor": {
        "@type": "Organization",
        "name": "Castiko",
        "url": getCurrentDomain()
      }
    };
  
    // Add optional properties if available
    if (profile.first_name) {
      structuredData.givenName = profile.first_name;
    }
    
    if (profile.last_name) {
      structuredData.familyName = profile.last_name;
    }
  
    if (profile.location) {
      structuredData.address = {
        "@type": "PostalAddress",
        "addressLocality": profile.location
      };
    }
  
    // Add social media links
    const sameAs: string[] = [];
    if (profile.social?.instagram && profile.social.instagram.trim()) {
      sameAs.push(`https://instagram.com/${profile.social.instagram.replace('@', '')}`);
    }
    if (profile.social?.imdb && profile.social.imdb.trim()) {
      sameAs.push(`https://www.imdb.com/name/${profile.social.imdb}`);
    }
    if (profile.social?.website && profile.social.website.trim()) {
      sameAs.push(profile.social.website);
    }
    
    if (sameAs.length > 0) {
      structuredData.sameAs = sameAs;
    }
  
    // Add skills if available
    if (profile.skills && profile.skills.length > 0) {
      structuredData.hasOccupation = {
        "@type": "Occupation",
        "name": "Actor",
        "skills": profile.skills.join(', ')
      };
    }
  
    // Remove existing structured data
    const existingScript = document.querySelector('script[type="application/ld+json"][data-profile]');
    if (existingScript) {
      existingScript.remove();
    }
  
    // Add new structured data
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-profile', 'true');
    script.textContent = JSON.stringify(structuredData, null, 2);
    document.head.appendChild(script);
  
    console.log('Structured data added for:', fullName);
  };
  
  // Function to clean up meta tags when component unmounts
  export const cleanupMetaTags = (): void => {
    const metaTagsToRemove = [
      'meta[property="og:title"]',
      'meta[property="og:description"]',
      'meta[property="og:image"]',
      'meta[property="og:image:secure_url"]',
      'meta[property="og:url"]',
      'meta[property="og:type"]',
      'meta[property="og:image:width"]',
      'meta[property="og:image:height"]',
      'meta[property="og:image:alt"]',
      'meta[property="og:image:type"]',
      'meta[name="twitter:card"]',
      'meta[name="twitter:title"]',
      'meta[name="twitter:description"]',
      'meta[name="twitter:image"]',
      'meta[name="twitter:image:alt"]',
      'meta[property="profile:first_name"]',
      'meta[property="profile:last_name"]',
      'meta[property="profile:username"]'
    ];
  
    metaTagsToRemove.forEach(selector => {
      const meta = document.querySelector(selector);
      if (meta) {
        meta.remove();
      }
    });
  
    // Remove structured data
    const structuredDataScript = document.querySelector('script[type="application/ld+json"][data-profile]');
    if (structuredDataScript) {
      structuredDataScript.remove();
    }
  
    // Reset document title
    document.title = 'Castiko';
  
    console.log('Meta tags cleaned up');
  };
  
  // Function to preload critical images for better performance
  export const preloadProfileImages = (profile: ProfileData): void => {
    const imagesToPreload = [];
    
    if (profile.profile_image) {
      imagesToPreload.push(profile.profile_image);
    }
    
    if (profile.photos && profile.photos.length > 0) {
      // Preload first few photos
      imagesToPreload.push(...profile.photos.slice(0, 3));
    }
  
    imagesToPreload.forEach(imageUrl => {
      if (imageUrl) {
        const link = document.createElement('link');
        link.rel = 'preload';
        link.as = 'image';
        link.href = imageUrl;
        document.head.appendChild(link);
      }
    });
  };
  
  // Function to update meta tags with fallback data when profile is loading
  export const setLoadingMetaTags = (username?: string): void => {
    const title = username ? `${username} - Actor Profile | Castiko` : 'Actor Profile | Castiko';
    const description = 'Professional actor profile on Castiko. View portfolio, photos, and contact information.';
    const image = getAbsoluteImageUrl(null); // Will use logo
    const url = window.location.href;
  
    document.title = title;
  
    const updateMetaTag = (selector: string, content: string, attribute: 'property' | 'name' = 'property'): void => {
      let meta = document.querySelector(selector) as HTMLMetaElement;
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute(attribute, selector.replace(`meta[${attribute}="`, '').replace('"]', ''));
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', content);
    };
  
    updateMetaTag('meta[name="description"]', description, 'name');
    updateMetaTag('meta[property="og:title"]', title);
    updateMetaTag('meta[property="og:description"]', description);
    updateMetaTag('meta[property="og:image"]', image);
    updateMetaTag('meta[property="og:url"]', url);
    updateMetaTag('meta[name="twitter:title"]', title, 'name');
    updateMetaTag('meta[name="twitter:description"]', description, 'name');
    updateMetaTag('meta[name="twitter:image"]', image, 'name');
  };