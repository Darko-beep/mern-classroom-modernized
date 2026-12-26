import nodemailer from 'nodemailer'
import config from '../../config/config'

const transporter = config.smtp ? nodemailer.createTransport(config.smtp) : null

export const sendPasswordResetEmail = async ({ to, resetUrl }) => {
  if (!transporter) {
    if (config.env === 'production') {
      throw new Error('SMTP is not configured for password recovery')
    }
    console.info(`Password reset link for ${to}: ${resetUrl}`)
    return
  }

  await transporter.sendMail({
    from: config.mailFrom,
    to,
    subject: 'Reset your classroom password',
    text: [
      'Hello,',
      '',
      'Someone asked to reset the password for your classroom account.',
      'Use this one-time link within 30 minutes:',
      resetUrl,
      '',
      'If you did not ask for this, you can ignore this email.'
    ].join('\n'),
    html: `<p>Hello,</p><p>Someone asked to reset the password for your classroom account.</p><p><a href="${resetUrl}">Choose a new password</a></p><p>This one-time link expires in 30 minutes. If you did not ask for this, you can ignore this email.</p>`
  })
}
