import { ArrowRight, X } from 'lucide-react'

export function Button({ children, variant = 'outline', className = '', ...props }) {
    return <button className={`button button-${variant} ${className}`} {...props}>{children}</button>
}

export function SectionTitle({ title, description, action }) {
    return <div className="section-title">
        <div><h2>{title}</h2>{description && <p>{description}</p>}</div>
        {action}
    </div>
}

export function Modal({ title, subtitle, onClose, children }) {
    return <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && onClose()}>
        <section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <header className="modal-heading">
                <div><h2 id="modal-title">{title}</h2><p>{subtitle}</p></div>
                <button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={17} /></button>
            </header>
            {children}
        </section>
    </div>
}

export function PageHeading({ eyebrow, title, description, action }) {
    return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</div>
}

export function Status({ children }) {
    return <span className={`status ${children === 'Draft' ? 'draft' : ''}`}><span />{children}</span>
}

export function GroupLine({ group, index }) {
    let studentSummary = 'Loading students…'
    if (!group.studentsLoading) {
        if (group.studentsError) studentSummary = group.studentsError
        else if (!group.students.length) studentSummary = 'No students assigned'
        else studentSummary = group.students.map(student => student.name).join(', ')
    }

    return <div className="group-line">
        <span className={`group-mark shade-${index % 3}`}>{group.name.slice(-1)}</span>
        <span className="group-line-copy">
            <strong>{group.name}</strong>
            <small>{group.className}</small>
            <small className={`group-students ${group.studentsError ? 'error' : ''}`}>{studentSummary}</small>
        </span>
        <ArrowRight size={15} className="subtle-arrow" />
    </div>
}

export function getQuestionCount(quiz) {
    return Array.isArray(quiz.questions) ? quiz.questions.length : quiz.questions
}
