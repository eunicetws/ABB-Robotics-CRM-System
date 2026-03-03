function showTab(tabName) {
  const tabs = document.querySelectorAll('.tab');
  const contents = document.querySelectorAll('.tab-content');

  if (!tabs || !contents) {
      console.error('Tabs or contents not found in the DOM.');
      return;
  }

  tabs.forEach(tab => {
      tab.classList.remove('active');
  });
  contents.forEach(content => {
      content.classList.remove('active');
  });

  const tabMapping = {
      'admin': 1,
      'sales': 2,
      'admin-signup': 1
  };

  const tabIndex = tabMapping[tabName];
  if (!tabIndex) {
      console.error('Invalid tab name:', tabName);
      return;
  }

  const clickedTab = document.querySelector(`.tab:nth-child(${tabIndex})`);
  if (clickedTab) {
      clickedTab.classList.add('active');
  } else {
      console.error('Clicked tab not found for:', tabName);
  }

  const contentToShow = document.getElementById(tabName);
  if (contentToShow) {
      contentToShow.classList.add('active');
  } else {
      console.error('Content not found for tab:', tabName);
  }
}

// Add eye covering animation
document.querySelectorAll('input[type="password"]').forEach(passwordInput => {
  passwordInput.addEventListener('focus', function() {
      const eyes = this.closest('.login-box').querySelector('.eyes');
      if (eyes) {
          eyes.classList.add('cover');
      }
  });

  passwordInput.addEventListener('blur', function() {
      const eyes = this.closest('.login-box').querySelector('.eyes');
      if (eyes) {
          eyes.classList.remove('cover');
      }
  });
});

// Handle sign-up form submission
document.getElementById('admin-signup-form').addEventListener('submit', function(event) {
  event.preventDefault();
  
  const username = document.getElementById('admin-signup-username').value;
  const password = document.getElementById('admin-signup-password').value;

  console.log('Sign Up Attempt:', {username, password });
  signUp(username, password);
  this.reset();
});

const signUp = async (username, password) => {
  try {
      const response = await axios.post("php/signUp.php", {username: username, password: password});
      console.log("Sign Up Response:", response.data); 
      if (response.data.success){
          alert(response.data.message);
          showTab('admin');
      } else {
          alert(response.data.message);
      }
  } catch (error){
      alert("Error: " + error);
  }
};

//Handle Login form submission
document.getElementById('admin-login-form').addEventListener('submit', async function(event) {
  event.preventDefault();
  
  const username = document.getElementById('admin-username').value;
  const password = document.getElementById('admin-password').value;
  const role_id = 1

  const success = await logIn(role_id, username, password);
  if(success){
      window.location.href= "homepageAdmin.html";
  }
  this.reset();
});

document.getElementById('sales-login-form').addEventListener('submit', async function(event) {
  event.preventDefault();
  
  const username = document.getElementById('sales-username').value;
  const password = document.getElementById('sales-password').value;
  const role_id = 2;

  const success = await logIn(role_id, username, password);
  if (success) {
      window.location.href = "homepageSR.html";
  }
  this.reset();
});

const logIn = async (role_id, username, password) => {
  try {
      const response = await axios.post("php/logIn.php", {username: username, password: password, role_id: role_id});
      console.log(response.data); 
      if (response.data.success){
          return true;
      } else {
          alert(response.data.message);
          return false;
      }
  } catch (error){
      alert("Error: " + error);
      return false;
  }
};