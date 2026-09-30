import DOMPurify from "dompurify";

type Props = {
    htmlBody:string
}

const EmailPreview = ({htmlBody}:Props) => {
  return (
    <div
    className='email-preview bg-white/5 rounded-lg p-4 border border-white/10 overflow-auto max-h-96'
    dangerouslySetInnerHTML={{__html:DOMPurify.sanitize(htmlBody)}}
    ></div>
  )
}

export default EmailPreview