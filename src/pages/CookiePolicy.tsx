import { Link } from 'react-router-dom'

export default function CookiePolicy() {
  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <nav className="bg-gradient-to-r from-blue-600 to-purple-800 text-white py-6">
        <div className="container mx-auto px-6">
          <Link to="/" className="text-2xl font-bold hover:text-blue-200 transition">
            ✂️ BarbersBook
          </Link>
        </div>
      </nav>

      {/* Content */}
      <div className="container mx-auto px-6 py-16 max-w-4xl">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">Cookie Policy</h1>
        {/* The day this wording went live. src/cookiePolicy.test.ts holds the
            page to what this site's code does: change the two together. */}
        <p className="text-gray-600 mb-8">Last updated: December 27, 2026</p>

        <div className="prose prose-lg max-w-none">
          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">1. What This Policy Covers</h2>
            <p className="text-gray-700 mb-4">
              EAN Solutions LLC ("we," "our," or "us") runs Barber's Book: the website at thebarbersbook.com, the booking and waitlist pages a barber shares with clients at app.thebarbersbook.com, and the Barber's Book mobile app. This policy says what each of them stores on your device and why. Our <Link to="/privacy" className="text-blue-600 hover:underline">Privacy Policy</Link> covers the rest of how we handle your data.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">2. What Cookies Are</h2>
            <p className="text-gray-700 mb-4">
              A cookie is a small file a website saves in your browser. A website can also keep small pieces of information in your browser's storage, and an app keeps information on your phone. In this policy "cookies" means all of these.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">3. What We Use</h2>

            <h3 className="text-xl font-semibold text-gray-900 mb-3">3.1 On Our Website (thebarbersbook.com)</h3>
            <ul className="list-disc pl-6 text-gray-700 mb-4 space-y-2">
              <li><strong>Analytics (PostHog):</strong> A cookie and an entry in your browser's storage give your browser a random ID. With it we count visits and see which pages are read and which buttons are tapped, so we can improve the site. If a page fails, we receive an error report. We do not record your screen.</li>
              <li><strong>Exam practice:</strong> The barber exam practice page keeps your progress in your browser's storage: which questions you have been shown, which you missed, and the round you are in. That is how the next round brings new questions and a reload does not lose your place.</li>
            </ul>
            <p className="text-gray-700 mb-4">
              We set no advertising cookies on the website.
            </p>

            <h3 className="text-xl font-semibold text-gray-900 mb-3">3.2 On Booking and Waitlist Pages (app.thebarbersbook.com)</h3>
            <ul className="list-disc pl-6 text-gray-700 mb-4 space-y-2">
              <li><strong>Analytics (PostHog):</strong> The same as on the website.</li>
              <li><strong>Your language:</strong> If you switch a page between English and Spanish, your browser's storage remembers the choice.</li>
              <li><strong>Your place in a waitlist:</strong> When you join a waitlist, your browser's storage keeps the check-in code for your place in line. It is removed if you leave the waitlist.</li>
              <li><strong>Bringing in payment history:</strong> When a barber opens their one-time link to bring payment history into the app, the browser tab's storage keeps that page signed in until the session ends or the tab is closed.</li>
              <li><strong>Card entry (Stripe):</strong> When a page asks for a card, the card form comes from Stripe. Stripe sets its own cookies to help prevent fraud. We do not see or store your full card number.</li>
            </ul>
            <p className="text-gray-700 mb-4">
              We set no advertising cookies on these pages.
            </p>

            <h3 className="text-xl font-semibold text-gray-900 mb-3">3.3 In the Mobile App</h3>
            <p className="text-gray-700 mb-4">
              An app does not use browser cookies, but it keeps information on your phone:
            </p>
            <ul className="list-disc pl-6 text-gray-700 mb-4 space-y-2">
              <li><strong>Sign-in:</strong> A token that keeps you signed in, and your settings.</li>
              <li><strong>Analytics (PostHog):</strong> To see which features are used, so we can improve the app.</li>
              <li><strong>Error reports (Sentry):</strong> So we can find and fix crashes.</li>
              <li><strong>Subscriptions (RevenueCat):</strong> To know whether you subscribe through the Apple App Store or Google Play.</li>
              <li><strong>Advertising:</strong> The app does not show ads. It does include Google's Mobile Ads software, which may start when the app opens and may collect information about your device, such as an advertising ID, as described in <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Google's Privacy Policy</a>. If we ever start showing ads, we will update this policy first.</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">4. Requests to Other Companies</h2>
            <p className="text-gray-700 mb-4">
              The website loads its fonts from Google Fonts. Google says its font service sets no cookies. As with any request your browser makes, Google sees your IP address.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">5. Your Choices</h2>

            <h3 className="text-xl font-semibold text-gray-900 mb-3">5.1 In Your Browser</h3>
            <p className="text-gray-700 mb-4">
              Your browser's settings let you see, block and delete cookies and stored information. If you block or delete them, some parts of our website and of the booking and waitlist pages may not work as expected. For example, a page may not remember your language or your exam practice progress.
            </p>

            <h3 className="text-xl font-semibold text-gray-900 mb-3">5.2 On Your Phone</h3>
            <p className="text-gray-700 mb-4">
              Your phone's settings control tracking and the advertising ID:
            </p>
            <ul className="list-disc pl-6 text-gray-700 mb-4 space-y-2">
              <li><strong>iOS:</strong> Settings → Privacy &amp; Security → Tracking</li>
              <li><strong>Android:</strong> Settings → Privacy → Ads (the path differs by phone)</li>
            </ul>

            <h3 className="text-xl font-semibold text-gray-900 mb-3">5.3 Do Not Track</h3>
            <p className="text-gray-700 mb-4">
              Some browsers can send a "Do Not Track" signal. There is no agreed standard for answering it, and we do not change what we collect when we receive one.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">6. Updates to This Policy</h2>
            <p className="text-gray-700 mb-4">
              We may update this Cookie Policy when what we use changes. We will post the new version on this page with a new date.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">7. Contact</h2>
            <p className="text-gray-700 mb-4">
              If you have questions about this policy, contact us at:
            </p>
            <p className="text-gray-700">
              <strong>EAN Solutions LLC</strong><br />
              Email: support@thebarbersbook.com
            </p>
          </section>
        </div>

        <div className="mt-12 pt-8 border-t">
          <Link to="/" className="text-blue-600 hover:text-blue-700 font-semibold">
            ← Back to Home
          </Link>
        </div>
      </div>
    </div>
  )
}
