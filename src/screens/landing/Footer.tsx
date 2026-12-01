import { Link } from 'react-router-dom';
import { HOME, useAuth } from '../../lib/auth';
import Icon from '../../components/Icon';
import { BrandMark } from '../../components/ui';

/** Site footer for the public pages. `base` is '' on the landing page and '/about' elsewhere, so the section links still work. */
export default function Footer({ base = '' }: { base?: string }) {
  const { session, profile } = useAuth();
  const signedIn = !!(session && profile);
  const year = new Date().getFullYear();
  const a = (hash: string) => `${base}#${hash}`;
  return (
    <footer className="ft" aria-labelledby="ft-h">
      <h2 id="ft-h" className="sr">About KinCare</h2>
      <div className="lp-wrap">
        <div className="ft-top">
          <div className="ft-brand">
            <Link className="ft-logo" to="/about" aria-label="KinCare home"><BrandMark size={34} on="dark" /><b>KinCare</b></Link>
            <p>Verified caregivers for parents in another city, with proof of every visit and a replacement within 4 hours if no one turns up.</p>
            <div className="ft-cta">
              {signedIn ? <Link className="btn ft-btn" to={HOME[profile!.role]}>Open my KinCare</Link> : <Link className="btn ft-btn" to="/signup">Create a family account</Link>}
              <a className="btn ft-ghost" href={a('call')}><Icon name="phone" size="sm" />Request a call</a>
            </div>
            <ul className="ft-trust" aria-label="What we promise">
              <li><Icon name="shield" size="sm" />ID, police and training checked</li>
              <li><Icon name="lock" size="sm" />Consent first, under the DPDP Act 2023</li>
              <li><Icon name="clock" size="sm" />Alert within 30 minutes of a missed visit</li>
            </ul>
          </div>
          <nav className="ft-cols" aria-label="Footer">
            <div><h3>Service</h3>
              <a href={a('how')}>How it works</a><a href={a('proof')}>Visit records</a><a href={a('pricing')}>Pricing</a><a href={a('questions')}>Questions</a></div>
            <div><h3>Families</h3>
              {signedIn ? <Link to={HOME[profile!.role]}>Open my KinCare</Link> : <><Link to="/signup">Create an account</Link><Link to="/login">Sign in</Link></>}
              <a href={a('call')}>Request a call</a><Link to="/try">Try the app</Link></div>
            <div><h3>Where we work</h3>
              <span>Chennai</span><span>Kolkata</span><span className="ft-muted">Matched by pin code</span></div>
            <div><h3>Trust and legal</h3>
              <Link to="/legal#privacy">Privacy policy</Link><Link to="/legal#terms">Terms of service</Link><Link to="/legal#data">Your data and deletion</Link><Link to="/legal#grievance">Grievances</Link></div>
            <div><h3>Contact</h3>
              <a href="mailto:hello@kincare.demo">hello@kincare.demo</a><span className="ft-muted">Replies within one working day</span><span className="ft-muted">Monday to Saturday, 9 am to 7 pm IST</span></div>
          </nav>
        </div>
        <div className="ft-note"><Icon name="info" size="sm" /><span>KinCare is a student prototype built for the IT for Managers capstone at Great Lakes Institute of Management, Chennai (Section 4, Group 5, Team TCS). Every person, address and booking shown is invented sample data. Payments are simulated and no real care is arranged.</span></div>
        <div className="ft-bottom">
          <span>© {year} KinCare. All rights reserved.</span>
          <span className="ft-dots"><span>Made in Chennai</span><span>All times in India time (IST)</span><span>English</span></span>
          <a className="ft-top-link" href="#top" onClick={e => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Back to top<Icon name="down" size="sm" className="ic-sm up" /></a>
        </div>
      </div>
    </footer>
  );
}
