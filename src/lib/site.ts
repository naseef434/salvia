/** Fill these in and the buttons appear. Anything left empty stays off the page. */
export const site = {
  whatsapp: "", // digits with country code, for example 91XXXXXXXXXX
  phone: "",
  email: "",
  address: "",
  /** Where the trip request is posted as JSON. Empty means the form only shows a preview. */
  endpoint: process.env.NEXT_PUBLIC_CONTACT_ENDPOINT ?? "",
};
