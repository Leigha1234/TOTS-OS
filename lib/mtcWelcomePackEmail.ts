import 'server-only'

const APP = 'https://moray-training-app.vercel.app'
const WHATSAPP = 'https://chat.whatsapp.com/I0zWtRBobxtEos0RjXh4VC?s=sw&p=i&iam=2'

export function welcomePackEmail() {
  const button = (label: string, url: string) => `
    <a href="${url}" style="display:block;background:#e8c547;color:#111;
    text-decoration:none;padding:15px 20px;border-radius:8px;
    font-weight:bold;text-align:center;margin:12px 0;">
      ${label} &rarr;
    </a>
  `

  const section = (number: string, title: string, content: string) => `
    <div style="padding:28px 0;border-bottom:1px solid #333;">
      <p style="color:#e8c547;font-size:11px;font-weight:bold;
      letter-spacing:2px;margin:0;">STEP ${number}</p>
      <h2 style="font-size:23px;color:#fff;margin:10px 0;">${title}</h2>
      <div style="font-size:15px;line-height:1.7;color:#ccc;">
        ${content}
      </div>
    </div>
  `

  return {
    subject: 'Welcome to the Pack | Your MTC Welcome Guide',
    html: `
    <!doctype html>
    <html lang="en">
    <body style="margin:0;background:#ededed;font-family:Arial,Helvetica,sans-serif;">
      <div style="max-width:600px;margin:24px auto;background:#111;color:#fff;">

        <div style="background:#080808;padding:40px 25px;text-align:center;
        border-bottom:4px solid #e8c547;">
          <p style="color:#e8c547;font-size:13px;font-weight:bold;
          letter-spacing:3px;">MORAY TRAINING CLUB</p>
          <h1 style="font-size:38px;line-height:1.1;margin:20px 0;">
            WELCOME<br>TO THE PACK.
          </h1>
          <p style="color:#aaa;font-size:15px;">
            So much more than a gym.
          </p>
        </div>

        <div style="padding:28px;">

          <p style="font-size:17px;line-height:1.7;color:#ddd;">
            Welcome to Moray Training Club! We're excited to have you
            as part of our community.
          </p>

          <p style="font-size:15px;line-height:1.7;color:#bbb;">
            Whether you're completely new to training or looking to
            take your fitness to the next level, we're here to help.
            Here's everything you need to get started.
          </p>

          ${section('01', 'Set up your MTC account', `
            <p>The MTC app is your home for bookings, progress,
            workouts and everything happening at the club.</p>
            <ol style="padding-left:20px;">
              <li>Open the MTC app using the button below.</li>
              <li>Select Sign Up if you don't already have an account.</li>
              <li>Use the same email address you used when purchasing
              your membership or course.</li>
              <li>Verify your email if prompted and sign in.</li>
              <li>Complete your account profile.</li>
            </ol>
            <p>Already have an account? Simply sign in.</p>
            ${button('OPEN THE MTC APP', APP)}
          `)}

          ${section('02', 'Add the app to your phone', `
            <p><strong style="color:#fff;">iPhone</strong><br>
            Open the app in Safari, tap Share and select
            Add to Home Screen.</p>
            <p><strong style="color:#fff;">Android</strong><br>
            Open the app in Chrome, tap the three-dot menu
            and select Add to Home Screen or Install App.</p>
            <p>You can then access MTC directly from your home screen.</p>
          `)}

          ${section('03', 'Complete your waivers', `
            <p>Before attending your first session, please complete
            your required health information and waivers.</p>
            <ol style="padding-left:20px;">
              <li>Sign in to your MTC account.</li>
              <li>Open the waivers section.</li>
              <li>Complete your health and medical information.</li>
              <li>Read and accept the required waivers.</li>
            </ol>
            <p>Booking for a child? Make sure their profile,
            guardian permissions and junior waivers are completed.</p>
            ${button('COMPLETE MY WAIVERS', APP + '/waivers')}
          `)}

          ${section('04', 'Explore our timetable', `
            <p>We offer a range of coached sessions and training
            opportunities, including:</p>
            <ul style="padding-left:20px;">
              <li>CrossFit</li>
              <li>HYROX</li>
              <li>Strength training</li>
              <li>Open Gym</li>
              <li>Run Club</li>
              <li>Junior sessions</li>
              <li>Specialist courses</li>
            </ul>
            <p>Our live timetable shows the latest session times,
            availability and booking options. Access depends on
            your membership or course.</p>
            ${button('VIEW TIMETABLE & BOOK', APP + '/book')}
          `)}

          ${section('05', 'Join the conversation', `
            <p>Our WhatsApp Mega Chat is a great way to meet other
            members, stay connected, ask questions and keep up
            with what's happening at the club.</p>
            <p>Joining is optional. Other group members may be
            able to see your phone number.</p>
            ${button('JOIN OUR WHATSAPP GROUP', WHATSAPP)}
          `)}

          ${section('06', 'Make the most of your training', `
            <p>Your MTC app is more than a booking system.
            Use it to track your progress and celebrate your wins.</p>

            <p><strong style="color:#e8c547;">Your important links</strong></p>

            ${button('LOG YOUR METRICS', APP + '/prs?tab=metrics')}
            ${button('SET & TRACK YOUR GOALS', APP + '/prs?tab=goals')}
            ${button('LOG YOUR FOOD & NUTRITION', APP + '/prs?tab=food')}
            ${button('LOG YOUR LIFTS & PERSONAL BESTS', APP + '/prs?tab=lifts')}
            ${button('LOG YOUR WORKOUTS', APP + '/prs?tab=own')}
            
            ${button('EXPLORE THE WORKOUT LIBRARY', APP + '/prs?tab=workouts')}
            ${button('TRACK YOUR BENCHMARKS', APP + '/prs?tab=benchmarks')}
            ${button('VIEW YOUR ATTENDANCE', APP + '/prs?tab=classes')}
            ${button('VIEW YOUR WORKOUT RESULTS', APP + '/prs?tab=trends')}
            ${button('MANAGE YOUR ACCOUNT', APP + '/account')}
            ${button('VIEW YOUR MEMBERSHIP', APP + '/membership')}
          `)}

          ${section('07', 'Your first session', `
            <ul style="padding-left:20px;">
              <li>Arrive around 10 minutes early.</li>
              <li>Bring water and comfortable training clothes.</li>
              <li>Let your coach know if you're new or have any injuries.</li>
              <li>Check in when you arrive.</li>
              <li>Don't worry about your fitness level.
              Our coaches can adapt sessions to suit you.</li>
            </ul>
          `)}

          <div style="padding:30px 0;text-align:center;">
            <h2 style="color:#e8c547;">WE'RE HERE TO HELP.</h2>
            <p style="color:#bbb;font-size:15px;line-height:1.7;">
              If you have any questions about your account,
              membership or training, get in touch.
            </p>
            <a href="mailto:moraytrainingclub@gmail.com"
            style="color:#e8c547;">moraytrainingclub@gmail.com</a>

            <h2 style="margin-top:35px;">SEE YOU AT THE CLUB.</h2>
            <p style="color:#e8c547;">The MTC Team</p>
          </div>
        </div>

        <div style="background:#080808;padding:25px;text-align:center;
        color:#999;font-size:12px;line-height:1.7;">
          MORAY TRAINING CLUB<br>
          CrossFit Moray | HYROX Moray<br>
          So much more than a gym.
        </div>

      </div>
    </body>
    </html>
    `
  }
}
