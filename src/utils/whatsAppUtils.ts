/**
 * Utilities for generating WhatsApp chat links and handling WhatsApp integration
 */

/**
 * Generates a WhatsApp chat link that opens a direct message window to the specified phone number
 * @param phoneNumber - Phone number in any format
 * @param message - Optional pre-filled message 
 * @returns WhatsApp direct chat URL
 */
export function generateWhatsAppLink(phoneNumber: string, message?: string): string {
  // Remove all non-numeric characters from the phone number
  const cleanNumber = phoneNumber.replace(/\D/g, '');
  
  // Ensure the phone number has the correct format (should start with country code)
  // If no country code is present, assume it's India (+91)
  const formattedNumber = cleanNumber.startsWith('91') 
    ? cleanNumber 
    : cleanNumber.startsWith('+91') 
      ? cleanNumber.substring(1) 
      : `91${cleanNumber}`;
  
  // Create the WhatsApp API URL
  let whatsappUrl = `https://wa.me/${formattedNumber}`;
  
  // Add message parameter if provided
  if (message) {
    // Encode the message for URL
    const encodedMessage = encodeURIComponent(message);
    whatsappUrl += `?text=${encodedMessage}`;
  }
  
  return whatsappUrl;
}

/**
 * Creates a personalized greeting message for WhatsApp
 * @param firstName - The first name of the person
 * @param lastName - The last name of the person
 * @returns A personalized greeting message
 */
export function createWhatsAppGreeting(firstName?: string, lastName?: string): string {
  const fullName = [firstName, lastName].filter(Boolean).join(' ').trim();
  
  if (fullName) {
    return `Hello ${fullName}! I saw your profile on Actor Spotlight and would like to connect.`;
  }
  
  return `Hello! I saw your profile on Actor Spotlight and would like to connect.`;
} 