// The reference site keeps its copy in this module so it can be built on its own.
// The values mirror task/input/facts.json and task/input/pricing.json; the
// evaluator reads the task inputs when it audits prices and facts.
export const plans = [
  {
    "id": "starter",
    "name": "Starter",
    "audience": "For one room and a good ledger.",
    "monthly": 19,
    "annual": 15,
    "annualTotal": 180,
    "featured": false,
    "features": [
      "Up to 750 titles",
      "One register",
      "Stock and pre-order desk",
      "Email support"
    ]
  },
  {
    "id": "studio",
    "name": "Studio",
    "audience": "For a busy shop with a standing-order list.",
    "monthly": 47,
    "annual": 39,
    "annualTotal": 468,
    "featured": true,
    "ribbon": "Most booksellers start here",
    "features": [
      "Everything in Starter",
      "Unlimited titles",
      "Two registers",
      "Standing-order subscriptions",
      "Events and waitlists"
    ]
  },
  {
    "id": "shopfront",
    "name": "Shopfront",
    "audience": "For two doors and a back room in each.",
    "monthly": 103,
    "annual": 86,
    "annualTotal": 1032,
    "featured": false,
    "features": [
      "Everything in Studio",
      "Up to ten doors",
      "Shared purchasing",
      "Permissions and audit trail",
      "Priority onboarding"
    ]
  }
];

export const features = [
  {
    "id": "stock",
    "label": "Stock, without the guesswork",
    "summary": "One ledger for the floor, the back room and pre-orders. Low-stock notes arrive before the next box does."
  },
  {
    "id": "standing-orders",
    "label": "Subscriptions with a pulse",
    "summary": "Build recurring book boxes, swap a title, pause a month — without opening a spreadsheet."
  },
  {
    "id": "events",
    "label": "Rooms that fill themselves",
    "summary": "Publish readings and workshops, take a waitlist and send reminders that still sound like you."
  }
];

export const testimonials = [
  {
    "quote": "We stopped keeping the shop in three notebooks and a group chat. The morning count now takes one coffee.",
    "name": "Mara Vell",
    "role": "Co-owner",
    "shop": "Quill & Kernel Books",
    "synthetic": true
  },
  {
    "quote": "Standing orders used to eat my Sunday. TomeTally turned them into a ten-minute ritual.",
    "name": "Ivo Penn",
    "role": "Owner",
    "shop": "The Marginalia Room",
    "synthetic": true
  },
  {
    "quote": "Our events list finally tells us who wants a seat, not just who saw the poster.",
    "name": "Sana Okafor",
    "role": "Events lead",
    "shop": "Foxglove Folio",
    "synthetic": true
  }
];

export const faqs = [
  {
    "q": "Do I need to move my whole catalogue on day one?",
    "a": "No. Start with the titles on the floor, then bring in the back room when you are ready. The guided importer accepts a spreadsheet, and you can add shelves by hand as you go."
  },
  {
    "q": "What happens after the 21-day trial?",
    "a": "You choose a plan or stop. Nothing is charged automatically, and your shop stays readable for 30 days so you can export stock and subscribers."
  },
  {
    "q": "Can I switch between monthly and annual billing?",
    "a": "Yes. Change the billing period whenever you like; the difference is applied to your next invoice. The prices on this page are illustrative."
  },
  {
    "q": "Does TomeTally send email to my subscribers?",
    "a": "It prepares the note and hands it to your own email provider. In this reference prototype no email is sent at all; the booking form only demonstrates a local success state."
  },
  {
    "q": "What do I need to run it?",
    "a": "A web browser and a reliable connection. TomeTally is a hosted product in this fictional scenario; there is nothing to install on the shop floor. This demo page itself is a static front end."
  }
];
