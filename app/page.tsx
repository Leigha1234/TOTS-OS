import Link from "next/link";

export const metadata = {
  title: "ORBI. | Business software for small teams and agencies",
  description: "Manage clients, projects, invoices and marketing in one workspace. Choose the modules that fit your business and explore ORBI with a 14-day free trial.",
};

const modules = [
  ["Clients & projects", "Keep contact details, notes, deadlines and the next piece of work together."],
  ["Calendar", "Plan appointments and project deadlines around the time you actually have."],
  ["Finance", "See what’s been paid, what’s outstanding and who needs a reminder."],
  ["Email marketing", "Turn a product launch or a quiet week into a campaign for your customers."],
  ["Social Studio", "Plan posts alongside the campaigns and client work they support."],
  ["Online store", "Manage products and orders alongside the rest of your business."],
];

const demo = "mailto:hello@orbi-os.co.uk?subject=ORBI%20demo%20request";

export default function HomePage() {
  return <main className="orbit">
    <style>{`
      .orbit{--ink:#103c31;--paper:#faf8f1;background:var(--paper);color:var(--ink);font:16px/1.6 Arial,Helvetica,sans-serif;min-height:100vh}
      .orbit *{box-sizing:border-box}
      .orbit :is(h1,h2,h3,p){margin:0}
      .orbit a{color:inherit;text-underline-offset:5px}
      .orbit :focus-visible{outline:3px solid #cf8941;outline-offset:5px}
      .orbit .wrap{width:min(1200px,90%);margin:auto}
      .orbit .dark{background:radial-gradient(ellipse at 78% 46%,#215346,transparent 55%),#08291f;color:var(--paper)}
      .orbit :is(nav,footer,.actions,.line){display:flex;align-items:center;gap:22px;flex-wrap:wrap}
      .orbit :is(nav,footer,.line){justify-content:space-between}
      .orbit nav{padding:23px 0;border-bottom:1px solid #ffffff30;font-size:14px}
      .orbit nav a{text-decoration:none}
      .orbit nav a:hover{text-decoration:underline}
      .orbit .brand{font:bold 32px Georgia;letter-spacing:-1px;display:flex;align-items:center;gap:12px}
      .orbit .ring{width:29px;height:29px;border:1px solid currentColor;border-radius:50%;position:relative;background:radial-gradient(circle,currentColor 16%,transparent 18%)}
      .orbit .ring:after{content:'';position:absolute;right:0;top:0;width:7px;height:7px;background:#dccba5;border-radius:50%}
      .orbit .btn{display:inline-flex;align-items:center;justify-content:center;padding:14px 23px;background:#eadbb9;color:#092d23;text-decoration:none;border-radius:6px;font-weight:bold;font-size:15px}
      .orbit .btn:hover{background:white;box-shadow:0 0 0 1px #79988b}
      .orbit .login{border:1px solid #ffffff66;border-radius:6px;padding:10px 19px}
      .orbit .hero{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:7%;padding:clamp(64px,8vw,125px) 0;overflow:hidden}
      .orbit small{display:block;font:bold 11px/1.6 Arial;letter-spacing:2px;text-transform:uppercase}
      .orbit .dark small,.orbit em{color:#e0cca4}
      .orbit :is(h1,h2){font:normal clamp(40px,4vw,64px)/1.08 Georgia;letter-spacing:-.045em;margin:18px 0 22px}
      .orbit h1{font-size:clamp(56px,7vw,108px);line-height:1}
      .orbit .lead{max-width:510px;font-size:18px;color:#d4e2db;margin-bottom:30px}
      .orbit .hint{font-size:14px;margin-top:15px;color:#d4e2db}
      .orbit figure{margin:0;position:relative;isolation:isolate;padding:10px}
      .orbit figure:before{content:'';position:absolute;inset:-9% 0;border:1px solid #dfc79955;border-radius:50%;transform:rotate(-28deg);z-index:-1;box-shadow:0 0 0 40px #ffffff05,0 0 0 41px #ffffff13}
      .orbit .screen{background:var(--paper);color:var(--ink);border-radius:15px;padding:clamp(18px,3vw,38px);box-shadow:0 24px 55px #00181066;font-size:14px}
      .orbit .screen small{color:var(--ink)}
      .orbit .screen h2{font-size:34px;margin:24px 0}
      .orbit .stats,.orbit .grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
      .orbit .stats div{background:#e6eee7;padding:16px 10px;border-radius:8px;font-size:12px}
      .orbit .stats div:first-child{background:var(--ink);color:white}
      .orbit strong{display:block;font:normal clamp(19px,2vw,32px) Georgia;margin-top:7px}
      .orbit .todo{margin-top:26px;font-weight:bold}
      .orbit .row{padding:12px 0;border-bottom:1px solid #17382d22;gap:6px}
      .orbit .row span{font-size:12px;color:#50655b}
      .orbit figcaption{text-align:center;color:#d4e2db;font-size:12px;margin-top:15px}
      .orbit .block{padding:clamp(52px,7vw,100px) 0}
      .orbit .grid{gap:30px;margin:36px 0}
      .orbit article{border-top:1px solid #aab9ad;padding-top:18px}
      .orbit h3{font:normal 27px Georgia;margin-bottom:10px}
      .orbit article p{color:#486057}
      .orbit .agency{background:#103c31}
      .orbit .agency p{max-width:650px;margin-bottom:26px}
      .orbit details{border-bottom:1px solid #bbc6bb;padding:18px 0}
      .orbit summary{cursor:pointer;font-weight:bold}
      .orbit details p{margin-top:12px;max-width:680px}
      .orbit footer{padding:26px 0;border-top:1px solid #bbc6bb;font-size:14px}
      @media(max-width:850px){
        .orbit .hero{grid-template-columns:1fr;gap:54px}
        .orbit figure{width:min(100%,560px);margin:auto;padding:0}
        .orbit .grid{grid-template-columns:1fr 1fr}
        .orbit nav .wide{display:none}
      }
      @media(max-width:530px){
        .orbit .grid{grid-template-columns:1fr}
        .orbit .stats{gap:5px}
        .orbit .stats div{padding:12px 6px}
        .orbit .actions{gap:15px}
        .orbit .brand{font-size:26px}
        .orbit .lead{font-size:16px}
      }
    `}</style>
    <div className="dark">
      <div className="wrap">
        <nav aria-label="Main">
          <Link className="brand" href="/"><span className="ring" aria-hidden="true"/>ORBI.</Link>
          <div className="actions">
            <a className="wide" href="#modules">Modules</a>
            <a className="wide" href="#agencies">For agencies</a>
            <Link className="wide" href="/find-your-setup">Plans</Link>
            <Link className="login" href="/login">Log in ↗</Link>
          </div>
        </nav>
        <section className="hero">
          <div>
            <small>For small businesses and agencies</small>
            <h1>Less admin.<br/><em>More orbit.</em></h1>
            <p className="lead">From the first enquiry to the final invoice, run your client work, calendar and marketing in one place.</p>
            <div className="actions">
              <Link className="btn" href="/find-your-setup">Find my setup →</Link>
              <a href={demo}>Request a demo</a>
            </div>
            <p className="hint">Choose your modules, then start your 14-day free trial.</p>
          </div>
          <figure>
            <div className="screen">
              <div className="line"><small>ORBI. / Home</small>Studio Fern</div>
              <h2>Good morning, Alex.</h2>
              <div className="stats">
                <div>Paid this month<strong>£6,420</strong></div>
                <div>Projects<strong>8</strong></div>
                <div>Tasks today<strong>3</strong></div>
              </div>
              <p className="todo">Today’s priorities</p>
              <div className="line row">Send the spring proposal<span>09:30</span></div>
              <div className="line row">Review campaign artwork<span>12:00</span></div>
              <div className="line row">Follow up invoice #104<span>£480 due</span></div>
            </div>
            <figcaption>Illustrative workspace · Example data</figcaption>
          </figure>
        </section>
      </div>
    </div>
    <section id="modules" className="wrap block">
      <small>Build your workspace</small>
      <h2>What does your week look like?</h2>
      <p>Start with the work you do most. Choose the modules that earn their place.</p>
      <div className="grid">{modules.map(([name,copy])=><article key={name}><h3>{name}</h3><p>{copy}</p></article>)}</div>
      <Link href="/find-your-setup">Explore my setup and pricing →</Link>
    </section>
    <section id="agencies" className="dark agency block">
      <div className="wrap">
        <small>ORBI. Agencies</small>
        <h2>More clients. <em>One login.</em></h2>
        <p>Manage client relationships from a dedicated agency workspace. See which organisations you work with and which tools each client has shared with you.</p>
        <a className="btn" href="mailto:hello@orbi-os.co.uk?subject=ORBI%20Agencies%20enquiry">Ask about agency access →</a>
      </div>
    </section>
    <section className="wrap block">
      <small>Getting started</small>
      <h2>Before you move in.</h2>
      <details><summary>How much does ORBI cost?</summary><p>Your price depends on your setup. <Link href="/find-your-setup">Explore the options</Link> and choose the tools you need before starting your trial.</p></details>
      <details><summary>Can I see ORBI before deciding?</summary><p>Yes. Choose a setup to start a 14-day free trial, or <a href={demo}>request a walkthrough by email</a>.</p></details>
      <details><summary>What if I already use other software?</summary><p><a href="mailto:hello@orbi-os.co.uk?subject=Moving%20to%20ORBI">Tell us what you use today</a> and what you want to bring across. We can discuss your options before you switch.</p></details>
    </section>
    <footer className="wrap"><span>© {new Date().getFullYear()} ORBI.</span><div className="actions"><a href={demo}>Contact</a><Link href="/login">Log in</Link><Link href="/find-your-setup">Find my setup →</Link></div></footer>
  </main>;
}

