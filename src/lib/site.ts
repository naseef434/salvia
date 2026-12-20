/** Fill these in and the buttons appear. Anything left empty stays off the page. */
export const site = {
  whatsapp: "", // digits with country code, for example 91XXXXXXXXXX
  phone: "",
  email: "",
  address: "",
  /** Where the trip request is posted as JSON. Empty means the form only shows a preview. */
  endpoint: process.env.NEXT_PUBLIC_CONTACT_ENDPOINT ?? "",
};

/** Address of a file in ./public. The live site sits in a subfolder, so plain "/photos/…" paths would miss. */
export const file = (path: string) => `${process.env.NEXT_PUBLIC_BASE ?? ""}${path}`;
