import useTitle from '../components/useTitle.js'
import { PageHeader, ContactBlock } from '../components/Sections.jsx'

export default function Contact() {
  useTitle('Contact', {
    description: 'Get in touch with Kurt Tristan R. Dela Rosa, a front-end and game developer, currently an intern at Inquirer.net.',
  })
  return (
    <>
      <PageHeader eyebrow="Contact" title="Let's build something together">
        Currently an intern at Inquirer.net. Happy to talk about projects and future roles in front-end, game, and
        Salesforce development, and in design and motion work.
      </PageHeader>
      <section className="container page-body">
        <ContactBlock />
      </section>
    </>
  )
}
