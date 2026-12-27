'use strict'

/**
 * Get unique error field name
 */
const getUniqueErrorMessage = (err) => {
    const fieldName = Object.keys(err.keyValue || err.keyPattern || {})[0]
    return fieldName
        ? fieldName.charAt(0).toUpperCase() + fieldName.slice(1) + ' already exists'
        : 'A record with these details already exists'
}

/**
 * Get the error message from error object
 */
const getErrorMessage = (err) => {
    let message = 'Something went wrong'

    if (err.code) {
        switch (err.code) {
            case 11000:
            case 11001:
                message = getUniqueErrorMessage(err)
                break
            default:
                message = 'Something went wrong'
        }
    } else {
        for (let errName in err.errors) {
            if (err.errors[errName].message) message = err.errors[errName].message
        }
    }

    return message
}

export default {getErrorMessage}
