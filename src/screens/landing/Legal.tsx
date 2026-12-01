import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BrandMark } from '../../components/ui';
import Footer from './Footer';
import './landing.css';

const S = ({ id, title, children }: { id: string; title: string; children: React.ReactNode }) => (
  <section id={id} className="lg-sec" aria-labelledby={id + '-h'}><h2 id={id + '-h'}>{title}</h2>{children}</section>
);

/** Privacy, terms, data and grievances in plain words, matching what the app actually does. */
export default function Legal() {
  const loc = useLocation();
  useEffect(() => {
    document.title = 'Privacy and terms | KinCare';
    const el = loc.hash && document.getElementById(loc.hash.slice(1));
    if (el) el.scrollIntoView(); else window.scrollTo(0, 0);
  }, [loc.hash]);
  return (
    <div className="lp">
      <header className="lp-nav scrolled"><div className="lp-wrap">
        <Link className="logo" to="/about" aria-label="KinCare home"><BrandMark /><b>KinCare</b></Link>
        <div className="lp-nav-cta"><Link className="btn quiet" to="/about">Back to KinCare</Link></div>
      </div></header>
      <main className="lp-wrap lg">
        <h1 className="lp-h2">Privacy and terms</h1>
        <p className="lp-lede">Plain words on what we collect, who sees it and what you agree to. Last updated 2 December 2026.</p>
        <nav className="lg-toc" aria-label="On this page"><a href="#privacy">Privacy policy</a><a href="#terms">Terms of service</a><a href="#data">Your data and deletion</a><a href="#grievance">Grievances</a></nav>
        <S id="privacy" title="Privacy policy">
          <p>We collect only what arranging care needs: your name, email and phone; your parent’s name, age, address, pin code, care needs and an emergency contact; and, during visits, the caregiver’s check-in time, location, door photo, tasks and your parent’s blood pressure and sugar readings.</p>
          <p>Nothing about your parent is saved until you record their consent. Health readings are seen only by you, your KinCare coordinator and the caregiver on that shift. A caregiver sees your parent’s address only while their shift is on. Location is recorded once, at check-in, and never tracked during the day.</p>
          <p>We do not sell data, show ads or keep copies of ID documents. Door photos are stored privately and shown to you through links that expire after an hour.</p>
        </S>
        <S id="terms" title="Terms of service">
          <p>Bookings are for at least 14 days of 12- or 24-hour shifts at one address. You pay the caregiver’s day rate for each day plus a KinCare membership of ₹1,999 a month.</p>
          <p>If no one checks in 30 minutes after a shift starts, we alert you and send a verified replacement within 4 hours. You can cancel a booking at any time: days that have not started are refunded at the day rate; the membership is not refunded.</p>
          <p>Caregivers are listed only after our coordinator has checked their ID, police verification and training.</p>
        </S>
        <S id="data" title="Your data and deletion">
          <p>You can correct your parent’s details at any time from their profile. Closing your account from the Account page permanently deletes your parents’ profiles, every reading, every check-in photo and location, and your booking history.</p>
        </S>
        <S id="grievance" title="Grievances">
          <p>Write to <a href="mailto:hello@kincare.demo">hello@kincare.demo</a> with “Grievance” in the subject. We acknowledge within 24 hours and aim to resolve it within 15 days.</p>
        </S>
        <p className="lg-note">KinCare is a student prototype for the IT for Managers capstone at Great Lakes Institute of Management, Chennai. These pages describe how the prototype behaves; they are not a legal agreement, and no real care or payment is arranged.</p>
      </main>
      <Footer base="/about" />
    </div>
  );
}
