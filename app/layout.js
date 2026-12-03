import './globals.css'

export const metadata = { title: 'MERN performance demo' }

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
