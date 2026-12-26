import { apiFetch } from '../auth/api-request'

const create = async (params, credentials, course) => {
    try {
        let response = await apiFetch('/api/courses/by/'+ params.userId, {
          method: 'POST',
          headers: {
            'Accept': 'application/json',
          },
          body: course
        })
          return response.json()
        } catch(err) { 
          console.log(err)
        }
  }
  
  const list = async (signal) => {
    try {
      let response = await apiFetch('/api/courses/', {
        method: 'GET',
        signal: signal,
      })
      return await response.json()
    } catch(err) {
      console.log(err)
    }
  }
  
  const read = async (params, credentials, signal) => {
    try {
      let response = await apiFetch('/api/courses/' + params.courseId, {
        method: 'GET',
        signal: signal,
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        }
      })
      return await response.json()
    } catch(err) {
      console.log(err)
    }
  }
  
  const update = async (params, credentials, course) => {
    try {
      let response = await apiFetch('/api/courses/' + params.courseId, {
        method: 'PUT',
        headers: {
          'Accept': 'application/json',
        },
        body: course
      })
      return await response.json()
    } catch(err) {
      console.log(err)
    }
  }
  
  const remove = async (params, credentials) => {
    try {
      let response = await apiFetch('/api/courses/' + params.courseId, {
        method: 'DELETE',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        }
      })
      return await response.json()
    } catch(err) {
      console.log(err)
    }
  }

  const listByInstructor = async (params, credentials, signal) => {
    try {
      let response = await apiFetch('/api/courses/by/'+params.userId, {
        method: 'GET',
        signal: signal,
        headers: {
          'Accept': 'application/json',
        }
      })
      return response.json()
    } catch(err){
      console.log(err)
    }
  }

  const newLesson = async (params, credentials, lesson) => {
    try {
      let response = await apiFetch('/api/courses/'+params.courseId+'/lesson/new', {
        method: 'PUT',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({lesson:lesson})
      })
      return response.json()
    } catch(err){
      console.log(err)
    }
  }
  const listPublished = async (signal) => {
    try {
      let response = await apiFetch('/api/courses/published', {
        method: 'GET',
        signal: signal,
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        }
      })
      return await response.json()
    } catch(err) {
      console.log(err)
    }
  }

  const uploadLessonVideo = async (courseId, lesson, file) => {
    try {
      const formData = new FormData()
      formData.append('video', file)
      formData.append('title', lesson.title || '')
      if (lesson.content) formData.append('content', lesson.content)
      const response = await apiFetch(`/api/courses/${courseId}/media`, {
        method: 'POST',
        body: formData
      })
      return await response.json()
    } catch (err) {
      console.log(err)
      return { error: 'We couldn’t upload that video. Please try again or choose a smaller file.' }
    }
  }

  export {
    create,
    list,
    read,
    update,
    remove,
    listByInstructor,
    newLesson,
    listPublished,
    uploadLessonVideo
  }
