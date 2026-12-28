import type { GuidesDict } from './guides'

// English copy for the guide pages. guides.es.ts must provide the same guides.
// Product claims follow the app (4.22) and the pricing section of the home
// page. Tax wording stays at "estimate": the app does not give tax advice and
// never holds money.

const en: GuidesDict = {
  updatedIso: '2026-12-11',
  updated: 'Updated December 2026',
  faqHeading: 'Common questions',
  moreHeading: 'More for barbers',
  ctaTitle: 'Track it on every cut, free.',
  ctaBody:
    "Barber's Book is a free app for iPhone and Android. Log a cut in seconds and see what you really take home.",
  footerHeading: 'Guides',
  guides: {
    calculator: {
      path: '/calculator',
      navLabel: 'Take-home calculator',
      metaTitle: 'Barber Take-Home Pay Calculator: Commission or Booth Rent',
      metaDescription:
        "Free calculator for barbers. Enter a typical week and see what you keep after the shop's cut or booth rent, your expenses and what you put away for taxes.",
      eyebrow: 'Take-home calculator',
      title: 'Barber take-home pay calculator',
      lede: "Enter a typical week and see what you actually keep after the shop's cut, your expenses and what you put away for taxes. It works for commission barbers and for booth renters.",
      calculator: true,
      sections: [
        {
          heading: 'How the math works',
          blocks: [
            { type: 'p', text: 'Take-home is what is left of your services and tips after three things come out, in this order:' },
            {
              type: 'ol',
              items: [
                "The shop's cut. On commission that is a percentage of your services, and your tips stay with you. On booth rent it is a flat amount each week.",
                'Your expenses: supplies, tools, products and anything else the chair costs you.',
                "Your tax set-aside: a percentage of what is left after the shop's cut and your expenses.",
              ],
            },
            { type: 'p', text: 'What remains is yours. The calculator multiplies the week by 52 to show roughly what that is over a year.' },
          ],
        },
        {
          heading: 'A worked example',
          blocks: [
            {
              type: 'p',
              text: 'The same week two ways: $1,200 in services, $160 in tips and $40 in expenses, with the tax slider left where the calculator starts (25%). On commission the shop takes 40% of services. On booth rent the chair costs $240 a week.',
            },
            {
              type: 'table',
              head: ['', '40% commission', '$240 booth rent'],
              rows: [
                ['Services', '$1,200', '$1,200'],
                ['Tips', '$160', '$160'],
                ["Shop's cut", '-$480', '-$240'],
                ['Expenses', '-$40', '-$40'],
                ['Tax set-aside (25%)', '-$210', '-$270'],
                ['Take-home', '$630', '$810'],
              ],
              total: true,
            },
            { type: 'link', label: 'Booth rent vs commission: where the break-even is', to: 'rentVsCommission' },
          ],
        },
        {
          heading: 'What should I set the tax slider to?',
          blocks: [
            {
              type: 'p',
              text: "That depends on where you live and what you earn, so ask an accountant for your number and set the slider to it. Where the slider starts is only a starting point, not a recommendation. The app works the same way: you set your own rate and can change it anytime.",
            },
            {
              type: 'p',
              text: "For a closer number to start from, the tax calculator by state estimates what a self-employed barber owes for the year: self-employment tax, federal income tax and the state's own income tax.",
            },
            { type: 'link', label: 'Open the tax calculator for your state', to: 'taxCalculator' },
            { type: 'note', text: 'This is an estimate to help you put money away as you go. It is not tax advice.' },
          ],
        },
        {
          heading: 'Track it for real',
          blocks: [
            {
              type: 'p',
              text: "A calculator shows a typical week. Barber's Book runs this same math on every cut you log, so the number is your actual week, month and year. Logging cuts, take-home, expenses and the tax estimate are free.",
            },
          ],
        },
      ],
    },

    rentVsCommission: {
      path: '/booth-rent-vs-commission',
      navLabel: 'Booth rent vs commission',
      metaTitle: "Booth Rent vs Commission for Barbers: Which Pays More? | Barber's Book",
      metaDescription:
        'Booth rent pays more once the commission on your services is higher than the rent. See the break-even point, a worked example and what the numbers leave out.',
      eyebrow: 'Guide',
      title: 'Booth rent vs commission: which leaves a barber with more?',
      lede: 'Booth rent leaves you with more once the commission you would pay on your services is higher than the rent. A barber doing $1,200 a week in services at 40% commission gives the shop $480. If the chair rents for $240, renting keeps $240 more a week before expenses and taxes.',
      sections: [
        {
          heading: 'The break-even point',
          blocks: [
            {
              type: 'p',
              text: 'Divide the weekly rent by the commission rate. Rent of $240 at 40% commission breaks even at $600 a week in services. Above that, renting keeps more. Below it, commission does. The table shows what the shop gets each way.',
            },
            {
              type: 'table',
              head: ['Services a week', '40% commission', '$240 rent', 'You keep more with'],
              rows: [
                ['$400', '$160', '$240', 'Commission (+$80)'],
                ['$600', '$240', '$240', 'Even'],
                ['$900', '$360', '$240', 'Booth rent (+$120)'],
                ['$1,200', '$480', '$240', 'Booth rent (+$240)'],
                ['$1,800', '$720', '$240', 'Booth rent (+$480)'],
              ],
            },
            { type: 'note', text: 'Tips are left out because in most shops they stay with the barber either way.' },
          ],
        },
        {
          heading: 'What the numbers leave out',
          blocks: [
            {
              type: 'ul',
              items: [
                'Slow weeks. Rent is due whether you cut 10 heads or 60. Commission moves with you.',
                'Who brings the clients. A commission shop usually sends you walk-ins and handles the booking. A booth renter builds their own book.',
                'Who buys supplies. Renters usually pay for their own products, tools and towels. Count that in your expenses.',
                'How you are paid and taxed. The paperwork can differ between the two, so ask the shop and an accountant before you switch.',
              ],
            },
            {
              type: 'p',
              text: 'Some shops charge a fee per cut instead. The math is the same idea: multiply the fee by the cuts you do in a week and compare it with the rent.',
            },
          ],
        },
        {
          heading: 'Run it with your own numbers',
          blocks: [
            { type: 'p', text: 'The calculator lets you switch between commission and booth rent with your own week.' },
            { type: 'link', label: 'Open the take-home calculator', to: 'calculator' },
            {
              type: 'p',
              text: "Barber's Book does this on every cut you log. Tell it how you get paid (commission, chair rent or a per-cut fee) and Money shows what is left after the shop's cut, your expenses and your tax estimate.",
            },
          ],
        },
      ],
      faq: [
        {
          q: 'Is booth rent or commission better for a new barber?',
          a: 'Commission is usually safer while you build a clientele, because what you owe the shop shrinks in a slow week. Booth rent starts to win once your weekly services stay above the break-even point: the rent divided by the commission rate.',
        },
        {
          q: 'How do I work out my break-even?',
          a: 'Divide your weekly rent by the commission rate. For $240 rent and 40% commission that is $600 a week in services. Earn more than that and renting leaves you with more.',
        },
        {
          q: 'Do tips count toward commission?',
          a: 'It depends on the shop, but tips usually stay with the barber. The calculator takes commission from services only. If your shop does it differently, adjust the percentage.',
        },
      ],
    },

    cashAndTips: {
      path: '/cash-and-tips',
      navLabel: 'Tracking cash and tips',
      metaTitle: "How Barbers Keep Track of Cash and Tips | Barber's Book",
      metaDescription:
        'Write down every cut when it happens: price, tip and how the client paid. What to record, why tips go on their own line, and how to put money away for taxes.',
      eyebrow: 'Guide',
      title: 'How barbers keep track of cash and tips',
      lede: 'Write down every cut when it happens: the price, the tip and how the client paid. Cash is the money that gets forgotten, and a record made at the chair is the only one you can trust at tax time.',
      sections: [
        {
          heading: 'What to record for each cut',
          blocks: [
            {
              type: 'ul',
              items: [
                'The service and the price.',
                'The tip, on its own line.',
                'How they paid: cash, Venmo, Cash App, Zelle or anything else you take.',
                'The date. The client name helps too, so you can see who is due back.',
              ],
            },
            {
              type: 'p',
              text: 'It takes a few seconds while the next client sits down. Doing it from memory at the end of the week is where cash goes missing.',
            },
          ],
        },
        {
          heading: 'Why tips go on their own line',
          blocks: [
            {
              type: 'p',
              text: 'Tips and services behave differently. Commission is usually taken from services, not tips. And when you look back at the year, you want to know what your prices earned and what your clients added on top.',
            },
          ],
        },
        {
          heading: 'Keep expenses in the same place',
          blocks: [
            {
              type: 'p',
              text: 'What came in is not what you kept. Chair rent, supplies, tools and products come out of it. Log each one when you pay it and keep a photo of the receipt, so one place shows money in, money out and what is left.',
            },
          ],
        },
        {
          heading: 'Put money away as you go',
          blocks: [
            {
              type: 'p',
              text: 'When you work for yourself, tax usually does not come out of your pay before it reaches you. A running estimate built from everything you logged, cash included, tells you how much to put away each week instead of finding out in April.',
            },
            {
              type: 'p',
              text: 'In the United States, quarterly estimated payments are due around April 15, June 15, September 15 and January 15.',
            },
            { type: 'link', label: 'Open the tax calculator for your state', to: 'taxCalculator' },
            { type: 'note', text: 'An estimate to help you save, not tax advice. Ask an accountant what applies to you.' },
          ],
        },
        {
          heading: 'Notebook, spreadsheet or app',
          blocks: [
            {
              type: 'ul',
              items: [
                'A notebook works if you add it up every week. Most people stop adding.',
                'A spreadsheet works if you will open it between clients. Most barbers will not.',
                'An app works if logging a cut is faster than writing it down, and it does the adding for you.',
              ],
            },
            {
              type: 'p',
              text: "Barber's Book is built for the third one. You log a cut with the price, the tip and how they paid. It keeps tips separate, takes off the shop's cut and your expenses, and keeps a running tax estimate. That part is free. At the end of the year you can email yourself an export for your accountant.",
            },
            { type: 'link', label: 'See what a typical week leaves you with', to: 'calculator' },
          ],
        },
      ],
      faq: [
        {
          q: 'Does the tax estimate include cash and tips?',
          a: "Yes. Every cut and tip you log counts toward the estimate, cash included. What the rules mean for you is a question for an accountant, and keeping tips on their own line all year makes that conversation short.",
        },
        {
          q: 'What is the easiest way to track cash as a barber?',
          a: 'Log each cut the moment it happens, with the price, the tip and the payment method. An app that does it in a few taps beats a notebook you have to add up later.',
        },
        {
          q: "Does Barber's Book take payments?",
          a: 'No. It tracks your money and never touches it. You record how each client paid; there are no card payments, payouts or processing fees. The one exception is a no-show fee under Premium Protect, charged to the card a client saved when they booked.',
        },
      ],
    },

    compare: {
      path: '/compare',
      navLabel: "Barber's Book vs booking apps",
      metaTitle: "Barber's Book vs Booksy, Squire and theCut: What Each Is For",
      metaDescription:
        "Booksy, Squire and theCut are built around appointments and card payments. Barber's Book is built around what you earn and keep. When each one fits.",
      eyebrow: 'Comparison',
      title: "Barber's Book vs booking apps like Booksy, Squire and theCut",
      lede: "Booksy, Squire and theCut are built around appointments and card payments. Barber's Book is built around your money: what you made, what the shop and your expenses took, and what you keep. Plenty of barbers use a booking app and Barber's Book side by side.",
      sections: [
        {
          heading: "What Barber's Book does",
          blocks: [
            {
              type: 'ul',
              items: [
                'Logs every cut in seconds, however it was paid: cash, Venmo, Cash App, Zelle or your own types.',
                "Shows your take-home after the shop's cut (commission, chair rent or a per-cut fee), your expenses and a tax estimate.",
                'Gives you a free booking link and appointment calendar, with client confirmations and reminders.',
                'Keeps a clients list and a walk-in waitlist with a QR code.',
                'Works in English and Spanish, on iPhone and Android.',
              ],
            },
          ],
        },
        {
          heading: 'What it does not do',
          blocks: [
            {
              type: 'ul',
              items: [
                'It does not take card payments for your cuts. It tracks that money and never touches it.',
                'It does not take deposits. No-show fees are part of Premium Protect, in the United States.',
                'It is not a marketplace where new clients search for a barber.',
                'It is not a point of sale, payroll or inventory system for a large shop.',
              ],
            },
          ],
        },
        {
          heading: 'When a booking app is the better fit',
          blocks: [
            {
              type: 'ul',
              items: [
                'You want clients to pay by card inside the app.',
                'You need to take deposits.',
                'You want new clients to find you in a marketplace.',
                'You run a shop that needs a register, payroll and inventory in one system.',
              ],
            },
          ],
        },
        {
          heading: 'What about no-show protection?',
          blocks: [
            {
              type: 'p',
              text: 'It is in the app as Premium Protect: $12.99 a month, in the United States, with no free trial. It includes everything in Premium. A client saves a card when they book, and you can charge the fee you set if they miss without cancelling. Card processing (3.5% plus 50 cents) comes out of each fee and the rest is yours, sent to your payout account 7 days after the charge. Before your first card you set up payouts with a US bank account and show a photo ID once.',
            },
            { type: 'link', label: 'How Premium Protect works', to: 'protect' },
          ],
        },
        {
          heading: "When Barber's Book is the better fit",
          blocks: [
            {
              type: 'ul',
              items: [
                'Most of your money comes in as cash, Venmo, Cash App or Zelle.',
                'You want to know what you actually keep after booth rent or commission, not just what came in.',
                'You want a number for taxes before April.',
                'You want a booking link without a monthly fee.',
              ],
            },
          ],
        },
        {
          heading: 'Using both',
          blocks: [
            {
              type: 'p',
              text: "A booking app can keep filling your calendar while Barber's Book keeps your books. Log each cut in Barber's Book whatever took the booking, and it stays the one place that shows your whole week, cash included.",
            },
          ],
        },
        {
          heading: 'What each costs',
          blocks: [
            {
              type: 'p',
              text: "Barber's Book is free to use. Premium is $4.99 a month in the United States after a 14-day free trial, and the price varies by country. Booking apps set their own subscriptions and payment fees, and those change, so check each app's site for current pricing.",
            },
          ],
        },
      ],
      faq: [
        {
          q: "Is Barber's Book a replacement for Booksy, Squire or theCut?",
          a: "Only if what you need is free online booking and a clear view of your money. If you need card payments, deposits or a client marketplace, keep the booking app and use Barber's Book for tracking what you keep.",
        },
        {
          q: "Does Barber's Book have online booking?",
          a: 'Yes. Every barber gets a free booking link and appointment calendar. Clients pick a service and a time without an account or an app download.',
        },
        {
          q: "Can I use Barber's Book with another booking app?",
          a: "Yes. Log each cut in Barber's Book as you finish it, however the client booked or paid.",
        },
      ],
    },

    protect: {
      path: '/premium-protect',
      navLabel: 'No-show protection',
      metaTitle: "No-Show Protection for Barbers: Premium Protect | Barber's Book",
      metaDescription:
        'Premium Protect: clients save a card when they book online. You can charge the fee you set if they miss without cancelling. $12.99 a month, United States only.',
      eyebrow: 'Premium Protect',
      title: 'No-show protection for barbers',
      lede: "Premium Protect is the level of Barber's Book with no-show protection. A client saves a card when they book online, and you can charge the fee you set if they miss the appointment without cancelling. It costs $12.99 a month, is sold in the United States only, and has no free trial.",
      cta: {
        title: 'Get Premium Protect in the app',
        body: "Download Barber's Book, open Booking and tap No-show protection. $12.99 a month in the United States, with no free trial.",
      },
      sections: [
        {
          heading: 'How it works',
          blocks: [
            {
              type: 'ol',
              items: [
                'Subscribe to Premium Protect in the app. Billing starts that day.',
                'Set it up once: add a US bank account for your payouts, show a photo ID and pick your fee. Clients are not asked for a card until all three are done.',
                'A client who books online gets a text with a link to add a card. The booking counts once they add it. Nothing is charged at booking.',
                'Before adding the card, the client sees the fee and how long they can still cancel free of charge.',
                'If they miss the appointment without cancelling, you can charge the fee from the appointment in the app. You decide each time: nothing is charged automatically.',
                'Your share is sent to your payout account 7 days after the charge.',
              ],
            },
          ],
        },
        {
          heading: 'What it costs',
          blocks: [
            {
              type: 'table',
              head: ['What you pay', 'Cost'],
              rows: [
                ['Premium Protect', '$12.99 a month'],
                ['Card processing, taken from each fee', '3.5% + 50 cents'],
              ],
            },
            {
              type: 'p',
              text: 'On a $20 fee, card processing is $1.20 and $18.80 is yours. Premium Protect includes everything in Premium, so you do not pay for both.',
            },
            { type: 'note', text: 'There is no free trial. You can cancel anytime in your app store.' },
          ],
        },
        {
          heading: 'The fee, and when you can charge it',
          blocks: [
            {
              type: 'ul',
              items: [
                'You pick one fee: $10, $15, $20, $25, $30, $35, $40 or $50.',
                'A fee is never more than the price of the service that was booked.',
                "You can charge it from 15 minutes after the appointment's start time, and for up to 7 days.",
                'The fee no longer applies if you move or cancel the appointment, or if the client cancels in time.',
                'The number of fees you can charge in a day and in a week is limited.',
                'The app lists every fee you charged and where its money is, under Your fees.',
              ],
            },
          ],
        },
        {
          heading: 'What your client sees',
          blocks: [
            {
              type: 'ul',
              items: [
                'A text with a link to add a card, after they book online. They need no app and no account.',
                'The fee, and the time until which they can cancel free of charge, before they add the card.',
                'No charge when the card is saved.',
                'A link in their confirmation text to cancel.',
                'A text if the fee is charged.',
              ],
            },
            { type: 'note', text: 'Card details are collected and stored by Stripe.' },
          ],
        },
        {
          heading: 'What you need',
          blocks: [
            {
              type: 'ul',
              items: [
                "Barber's Book on iPhone or Android, version 4.23.0 or later.",
                'A US bank account for your payouts.',
                "A photo ID check, done once: a driver's license, passport or state ID, plus a selfie. The check is run by Stripe.",
              ],
            },
            { type: 'note', text: 'Your first payout is looked over before it is sent, which can add a few days.' },
          ],
        },
        {
          heading: 'What it is not',
          blocks: [
            {
              type: 'ul',
              items: [
                'It is not a deposit or a prepayment. Nothing is charged when a client books.',
                'It does not take card payments for your cuts or your tips. You still record how each client paid.',
                "It is not a promise of the money. A card can be declined, and a client's bank can reverse a charge.",
                'It is not sold outside the United States.',
              ],
            },
          ],
        },
      ],
      faq: [
        {
          q: 'Does Premium Protect have a free trial?',
          a: 'No. Billing starts the day you subscribe. You can cancel anytime in your app store.',
        },
        {
          q: 'Do I need Premium as well?',
          a: 'No. Premium Protect includes everything in Premium.',
        },
        {
          q: 'Is a client charged automatically when they miss?',
          a: "No. You decide each time. If a client misses without cancelling, you can charge the fee from that appointment, from 15 minutes after its start time and for up to 7 days.",
        },
        {
          q: 'How much of a fee do I keep?',
          a: "Everything except card processing, which is 3.5% of the fee plus 50 cents. Barber's Book does not take a cut of your fees. On a $20 fee you keep $18.80.",
        },
        {
          q: 'When am I paid?',
          a: 'Your share is sent to your payout account 7 days after the charge. Your first payout is looked over before it is sent, which can add a few days.',
        },
        {
          q: 'What if a fee is refunded or disputed?',
          a: "If a fee is refunded, or the client's bank returns it to the client, you are not paid for it. While a bank is deciding a dispute, your share is on hold. A share that was already sent can be taken back.",
        },
        {
          q: 'Can I use it outside the United States?',
          a: 'No. Premium Protect is sold in the United States only, and payouts need a US bank account.',
        },
      ],
    },

    faq: {
      path: '/faq',
      navLabel: 'FAQ',
      metaTitle: "Barber's Book FAQ: Price, Features and How It Works",
      metaDescription:
        "Answers about Barber's Book: what it is, what is free, what Premium costs, whether it takes card payments, how the tax estimate works, booking and your data.",
      eyebrow: 'FAQ',
      title: "Barber's Book: questions and answers",
      lede: "Barber's Book is a free app for barbers on iPhone, iPad and Android. You log each cut in a few seconds and it shows what you really take home after the shop's cut, your expenses and a tax estimate. It also gives you a free booking link, a calendar, a clients list and a walk-in waitlist.",
      sections: [],
      faq: [
        {
          q: "Is Barber's Book really free?",
          a: 'Yes. Logging cuts and tips, take-home, expenses, the tax estimate, online booking, the calendar, the clients list and the waitlist are free, with no card needed. In Money, Free shows this month and last.',
        },
        {
          q: 'How much does Premium cost?',
          a: 'In the United States Premium is $4.99 a month after a 14-day free trial. In other countries the price is set per country and currency, and your app store shows it before you subscribe. You can cancel anytime in your app store.',
        },
        {
          q: 'What does Premium add?',
          a: "Your full money history (every month and year), clients due back, tax set-aside tracking, recurring appointments, your shop's look on your booking and waitlist pages, automatic waitlist texts and emails, unlimited data export, a shop-wide booking page, your own text for closed days and more than one location.",
        },
        {
          q: "Does Barber's Book take card payments?",
          a: 'No. It tracks your money and never touches it. There are no card payments, payouts, deposits or processing fees. You record how each client paid: cash, Venmo, Cash App, Zelle or a type you add. The one exception is a no-show fee under Premium Protect, charged to the card a client saved when they booked.',
        },
        {
          q: "Does Barber's Book have no-show protection?",
          a: 'Yes, in the United States, with Premium Protect ($12.99 a month, no free trial). A client saves a card when they book, and you can charge the fee you set if they miss without cancelling. Card processing (3.5% plus 50 cents) comes out of each fee, and the rest is sent to your payout account 7 days after the charge.',
        },
        {
          q: 'Does it work for booth renters and commission barbers?',
          a: "Yes. You tell it how you get paid (commission, chair rent or a per-cut fee) and it takes the shop's cut off before it shows your take-home. It also works for shop owners.",
        },
        {
          q: 'How does the tax estimate work?',
          a: "It is a running estimate built from everything you logged, cash included: your own rate on what is left after the shop's cut and your expenses. You set the rate and can change it anytime. It is an estimate, not tax advice, and the app never holds your money.",
        },
        {
          q: 'Do my clients need the app to book?',
          a: 'No. They open your booking link, pick a service and an open time, and enter their name and a phone number or email. No account and no download.',
        },
        {
          q: 'Does the booking page cost anything?',
          a: 'No. The booking link, the calendar, client confirmations and reminders are free, with no fee per booking. Premium adds your logo and colors, recurring appointments and a shop-wide page.',
        },
        {
          q: 'How is it different from booking apps?',
          a: "Booking apps are built around appointments and card payments. Barber's Book is built around what you earn and keep, and it never handles the money itself. Many barbers use both.",
        },
        {
          q: 'Is it available in Spanish?',
          a: 'Yes. The app, the booking page and the messages your clients get work in English and Spanish.',
        },
        {
          q: 'Which phones does it work on?',
          a: 'iPhone and iPad from the App Store, and Android phones from Google Play.',
        },
        {
          q: 'What happens to my history on the Free version?',
          a: 'Nothing is deleted. Free shows this month and last in Money. Older entries stay saved and show again on Premium.',
        },
        {
          q: 'Can I get my data out?',
          a: 'Yes. You can email yourself an export. Free includes one export a year and Premium is unlimited.',
        },
        {
          q: "Who makes Barber's Book and how do I reach support?",
          a: "Barber's Book is made by EAN Solutions LLC. Write to support@thebarbersbook.com.",
        },
      ],
    },
  },
}

export default en
