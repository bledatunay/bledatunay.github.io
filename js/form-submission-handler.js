

function validEmail(email) { // see:
  // deliberately permissive: something@domain.tld, incl. "+" tags and long TLDs
  var re = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)*\.[^\s@.]{2,}$/;

  return re.test(email);
}

function validateHuman() {
	// validation comes here, returning "true" 
}

// get all data in form and return object
function getFormData() {
  var form = document.getElementById("gform");
  var elements = form.elements; // all form elements
  var fields = Object.keys(elements).filter(function(k) {
        return (elements[k].name !== "g-recaptcha-response");
  }).map(function(k) {
    if(elements[k].name !== undefined) {
      return elements[k].name;
    // special case for Edge's html collection
    }else if(elements[k].length > 0){
      return elements[k].item(0).name;
    }
  }).filter(function(item, pos, self) {
    return self.indexOf(item) == pos && item;
  });
  var data = {};
  fields.forEach(function(k){
    data[k] = elements[k].value;
    var str = ""; // declare empty string outside of loop to allow
                  // it to be appended to for each item in the loop
    if(elements[k].type === "checkbox"){ // special case for Edge's html collection
      str = str + elements[k].checked + ", "; // take the string and append 
                                              // the current checked value to 
                                              // the end of it, along with 
                                              // a comma and a space
      data[k] = str.slice(0, -2); // remove the last comma and space 
                                  // from the  string to make the output 
                                  // prettier in the spreadsheet
    }else if(elements[k].length){
      for(var i = 0; i < elements[k].length; i++){
        if(elements[k].item(i).checked){
          str = str + elements[k].item(i).value + ", "; // same as above
          data[k] = str.slice(0, -2);
        }
      }
    }
  });

  // add form-specific values into the data
  data.gresp = document.getElementById("g-recaptcha-response").value;
  data.formDataNameOrder = JSON.stringify(fields);
  data.formGoogleSheetName = form.dataset.sheet || "responses"; // default sheet name
  data.formGoogleSendEmail = form.dataset.email || ""; // no email by default

  console.log(data);
  return data;
}

// true only if the server accepted the message
function isSuccessResponse(xhr) {
  if (xhr.status < 200 || xhr.status >= 300) { return false; }
  try {
    return JSON.parse(xhr.responseText).result !== "error";
  } catch (e) {
    return true; // not JSON: the status code is all we have
  }
}

function showSendError() {
  document.getElementById("gform").style.display = "block";
  document.getElementById("thankyou_message").style.display = "none";
  document.getElementById("cs-email").style.display = "none";
  document.getElementById("cs-name").style.display = "none";
  document.getElementById("cs-message").style.display = "none";
  document.getElementById("cs-load").style.display = "none";
  document.getElementById("cs-error").style.display = "block";
  document.getElementById("cs-button-submit").disabled = false;
}

function handleFormSubmit(event) {  // handles form submit withtout any jquery
    
  event.preventDefault();           // we are submitting via xhr below
  var data = getFormData();         // get the values submitted in the form


  if (validateHuman()) {
        document.getElementById("gform").style.display = "none";
        document.getElementById("thankyou_message").style.display = "block";
	return false;
  }

  if( !validEmail(data.email) ) {   // if email is not valid show error
    document.getElementById("cs-email").style.display = "block";
	document.getElementById("cs-name").style.display = "none";
	document.getElementById("cs-message").style.display = "none";
	document.getElementById("cs-error").style.display = "none";
    return false;
  } else if( document.getElementById("name").value.length < 2 ) {   // if name is empty show error
    document.getElementById("cs-email").style.display = "none";
	document.getElementById("cs-name").style.display = "block";
	document.getElementById("cs-message").style.display = "none";
	document.getElementById("cs-error").style.display = "none";
    return false;
  } else if( document.getElementById("message").value.length < 10 ) {   // if message is empty show error
    document.getElementById("cs-email").style.display = "none";
	document.getElementById("cs-name").style.display = "none";
	document.getElementById("cs-message").style.display = "block";
	document.getElementById("cs-error").style.display = "none";
    return false;
  } else {
	
	document.getElementById("cs-email").style.display = "none";
	document.getElementById("cs-name").style.display = "none";
	document.getElementById("cs-message").style.display = "none";
	document.getElementById("cs-error").style.display = "none";
	document.getElementById("cs-load").style.display = "block";
	document.getElementById("cs-button-submit").disabled = true;
	  
    var url = event.target.action;  //
    var xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.withCredentials = false;
    xhr.setRequestHeader("Content-Type", "application/x-www-form-urlencoded");
    xhr.onload = function() {
        console.log( xhr.status, xhr.statusText )
        console.log(xhr.responseText);
        if (!isSuccessResponse(xhr)) {
            showSendError();
            // the reCAPTCHA token is single-use: ask for a new one, solving it re-enables the button
            if (window.grecaptcha && window.grecaptcha.reset) {
                window.grecaptcha.reset();
                document.getElementById("cs-button-submit").disabled = true;
            }
            return;
        }
        document.getElementById("gform").style.display = "none"; // hide form
        document.getElementById("thankyou_message").style.display = "block";
        return;
    };
    // url encode form data for sending as post data
    var encoded = Object.keys(data).map(function(k) {
        return encodeURIComponent(k) + "=" + encodeURIComponent(data[k])
    }).join('&')
    xhr.send(encoded);
	xhr.onerror = function() {
		console.log("An error occurred - probably a JavaScript blocker.")
		showSendError();
	}
  }
}
function loaded() {
  console.log("Contact form submission handler loaded successfully.");
  // bind to the submit event of our form
  var form = document.getElementById("gform");
  form.addEventListener("submit", handleFormSubmit, false);
  document.getElementById("cs-button-submit").disabled = true;
};
document.addEventListener("DOMContentLoaded", loaded, false);
