import React from "react";
import { Heading, Text } from "./ui/typography";
import { TYPOGRAPHY, CATAMARAN_WEIGHTS, VOLLKORN_WEIGHTS } from "@/lib/typography";

export function TypographyDemo() {
  return (
    <div className="p-8 space-y-8 max-w-4xl mx-auto">
      <div className="space-y-2">
        <Heading.h1>Typography Example (Heading.h1)</Heading.h1>
        <Text.lead>
          This is a lead paragraph using the Catamaran font. It's designed to stand out a bit more than regular text.
        </Text.lead>
      </div>

      <div className="space-y-4">
        <Heading.h2>Heading Styles (Heading.h2)</Heading.h2>
        
        <div className="space-y-2">
          <Heading.h1>Heading Level 1 - Vollkorn Font</Heading.h1>
          <Heading.h2>Heading Level 2 - Vollkorn Font</Heading.h2>
          <Heading.h3>Heading Level 3 - Vollkorn Font</Heading.h3>
          <Heading.h4>Heading Level 4 - Vollkorn Font</Heading.h4>
        </div>
      </div>

      <div className="space-y-4">
        <Heading.h2>Text Styles (Heading.h2)</Heading.h2>
        
        <div className="space-y-4">
          <div>
            <Heading.h4>Lead Text</Heading.h4>
            <Text.lead>
              This is lead text using the Catamaran font. It's larger and more prominent than regular text.
            </Text.lead>
          </div>
          
          <div>
            <Heading.h4>Large Text</Heading.h4>
            <Text.large>
              This is large text using the Catamaran font. It's slightly larger than the default text.
            </Text.large>
          </div>
          
          <div>
            <Heading.h4>Default Text</Heading.h4>
            <Text.default>
              This is default text using the Catamaran font. This is the standard paragraph style
              that will be used throughout the application. The quick brown fox jumps over the lazy dog.
            </Text.default>
          </div>
          
          <div>
            <Heading.h4>Small Text</Heading.h4>
            <Text.small>
              This is small text using the Catamaran font. It's smaller than the default text.
            </Text.small>
          </div>
          
          <div>
            <Heading.h4>Muted Text</Heading.h4>
            <Text.muted>
              This is muted text using the Catamaran font. It's styled to be less prominent.
            </Text.muted>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <Heading.h2>Regular HTML Elements</Heading.h2>
        
        <div className="space-y-4">
          <div>
            <h1>Regular h1 tag (Vollkorn)</h1>
            <h2>Regular h2 tag (Vollkorn)</h2>
            <h3>Regular h3 tag (Vollkorn)</h3>
            <p>Regular paragraph tag (Catamaran). The quick brown fox jumps over the lazy dog.</p>
            <button className="px-4 py-2 bg-primary text-white rounded-md mt-2">
              Regular Button (Catamaran)
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <Heading.h2>Typography Utility Classes</Heading.h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="border p-4 rounded-lg">
            <Heading.h3>TYPOGRAPHY Constants</Heading.h3>
            <div className="space-y-2 mt-4">
              <p className={TYPOGRAPHY.h1}>Typography h1</p>
              <p className={TYPOGRAPHY.h2}>Typography h2</p>
              <p className={TYPOGRAPHY.h3}>Typography h3</p>
              <p className={TYPOGRAPHY.h4}>Typography h4</p>
              <p className={TYPOGRAPHY.subtitle1}>Typography subtitle1</p>
              <p className={TYPOGRAPHY.subtitle2}>Typography subtitle2</p>
              <p className={TYPOGRAPHY.body1}>Typography body1 - The quick brown fox jumps over the lazy dog.</p>
              <p className={TYPOGRAPHY.body2}>Typography body2 - The quick brown fox jumps over the lazy dog.</p>
              <p className={TYPOGRAPHY.button}>Typography button</p>
              <p className={TYPOGRAPHY.caption}>Typography caption - Small text for captions and details</p>
              <p className={TYPOGRAPHY.overline}>Typography overline</p>
            </div>
          </div>
          
          <div className="border p-4 rounded-lg">
            <Heading.h3>Font Weights</Heading.h3>
            <div className="mt-4">
              <Heading.h4>Catamaran Weights</Heading.h4>
              <div className="space-y-2 mt-2">
                <p className={`font-catamaran font-[${CATAMARAN_WEIGHTS.thin}]`}>Thin (100) - Catamaran</p>
                <p className={`font-catamaran font-[${CATAMARAN_WEIGHTS.extraLight}]`}>Extra Light (200) - Catamaran</p>
                <p className={`font-catamaran font-[${CATAMARAN_WEIGHTS.light}]`}>Light (300) - Catamaran</p>
                <p className={`font-catamaran font-[${CATAMARAN_WEIGHTS.regular}]`}>Regular (400) - Catamaran</p>
                <p className={`font-catamaran font-[${CATAMARAN_WEIGHTS.medium}]`}>Medium (500) - Catamaran</p>
                <p className={`font-catamaran font-[${CATAMARAN_WEIGHTS.semiBold}]`}>SemiBold (600) - Catamaran</p>
                <p className={`font-catamaran font-[${CATAMARAN_WEIGHTS.bold}]`}>Bold (700) - Catamaran</p>
                <p className={`font-catamaran font-[${CATAMARAN_WEIGHTS.extraBold}]`}>Extra Bold (800) - Catamaran</p>
                <p className={`font-catamaran font-[${CATAMARAN_WEIGHTS.black}]`}>Black (900) - Catamaran</p>
              </div>
              
              <Heading.h4 className="mt-6">Vollkorn Weights</Heading.h4>
              <div className="space-y-2 mt-2">
                <p className={`font-vollkorn font-[${VOLLKORN_WEIGHTS.regular}]`}>Regular (400) - Vollkorn</p>
                <p className={`font-vollkorn font-[${VOLLKORN_WEIGHTS.medium}]`}>Medium (500) - Vollkorn</p>
                <p className={`font-vollkorn font-[${VOLLKORN_WEIGHTS.semiBold}]`}>SemiBold (600) - Vollkorn</p>
                <p className={`font-vollkorn font-[${VOLLKORN_WEIGHTS.bold}]`}>Bold (700) - Vollkorn</p>
                <p className={`font-vollkorn font-[${VOLLKORN_WEIGHTS.extraBold}]`}>Extra Bold (800) - Vollkorn</p>
                <p className={`font-vollkorn font-[${VOLLKORN_WEIGHTS.black}]`}>Black (900) - Vollkorn</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 