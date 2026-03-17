const API="https://github-storage-api.vercel.app/api"

let totalSize=0



// THEME

if(localStorage.getItem("theme")==="dark"){
document.body.classList.add("dark")
}

document.getElementById("themeToggle").onclick=()=>{
document.body.classList.toggle("dark")
localStorage.setItem(
"theme",
document.body.classList.contains("dark")?"dark":"light"
)
}



// SESSION CHECK

function checkSession(){

const session=localStorage.getItem("session")

if(!session) return false

if(Date.now()>session){
localStorage.removeItem("session")
return false
}

return true

}



window.onload=function(){

if(checkSession()){

document.getElementById("loginPage").style.display="none"
document.getElementById("app").classList.remove("hidden")

loadFiles()

}

}



// LOGIN

async function login(){

const pin=document.getElementById("pin").value

const res=await fetch(API+"/auth",{
method:"POST",
headers:{"Content-Type":"application/json"},
body:JSON.stringify({pin})
})

if(res.ok){

const data=await res.json()

localStorage.setItem("session",data.expires)

document.getElementById("loginPage").style.display="none"
document.getElementById("app").classList.remove("hidden")

loadFiles()

}else{

Swal.fire("PIN salah")

}

}



// FOLDER SYSTEM

function getFolder(file){

const type=file.type

if(type.includes("image")) return "photos/"
if(type.includes("video")) return "videos/"
if(type.includes("audio")) return "music/"
if(type.includes("pdf")||type.includes("text")) return "documents/"

return "others/"

}



// MULTI UPLOAD

async function uploadFile(){

const files=document.getElementById("fileInput").files

if(files.length===0){
Swal.fire("File belum dipilih")
return
}

Swal.fire({
title:"Uploading...",
allowOutsideClick:false,
didOpen:()=>Swal.showLoading()
})

for(const file of files){

const reader=new FileReader()

await new Promise(resolve=>{

reader.onload=async()=>{

const content=reader.result.split(",")[1]

const folder=getFolder(file)

await fetch(API+"/github",{
method:"POST",
headers:{"Content-Type":"application/json"},
body:JSON.stringify({
action:"upload",
path:folder+file.name,
content
})
})

resolve()

}

reader.readAsDataURL(file)

})

}

document.getElementById("fileInput").value=""

Swal.fire("Upload selesai")

loadFiles()

}



// LOAD FILES

async function loadFiles(){

const res=await fetch(API+"/github",{
method:"POST",
headers:{"Content-Type":"application/json"},
body:JSON.stringify({action:"list"})
})

const data=await res.json()

const container=document.getElementById("fileSections")

container.innerHTML=""

totalSize=0

const folders={
photos:[],
videos:[],
music:[],
documents:[],
others:[]
}

data.tree.forEach(file=>{

if(file.type==="blob"){

totalSize+=file.size||0

const name=file.path.split("/")[0]

if(folders[name]) folders[name].push(file)
else folders.others.push(file)

}

})

for(const folder in folders){

if(folders[folder].length===0) continue

const section=document.createElement("div")

section.innerHTML=`<h3>${folder.toUpperCase()}</h3>`

const grid=document.createElement("div")
grid.className="file-grid"

folders[folder].forEach(file=>{

const div=document.createElement("div")
div.className="file-item"

div.innerHTML=`
<p>${file.path}</p>

<button onclick="previewFile('${file.path}')">Preview</button>
<button onclick="deleteFile('${file.path}')">Delete</button>
<button onclick="copyLink('${file.path}')">Copy</button>
`

grid.appendChild(div)

})

section.appendChild(grid)
container.appendChild(section)

}

updateUsage()

}



function updateUsage(){

const max=1024*1024*1024

const percent=(totalSize/max)*100

document.getElementById("usageFill").style.width=percent+"%"

document.getElementById("usageText").innerText=
(Math.round(totalSize/1024/1024*10)/10)+" MB / 1 GB"

}



// PREVIEW

async function previewFile(path){

const res=await fetch(API+"/github",{
method:"POST",
headers:{"Content-Type":"application/json"},
body:JSON.stringify({action:"get",path})
})

const data=await res.json()

const url=data.download_url

const modal=document.getElementById("previewModal")
const content=document.getElementById("previewContent")

if(path.match(/\.(jpg|png|jpeg|gif|webp)$/i)){
content.innerHTML=`<img src="${url}">`
}
else if(path.match(/\.(mp4|webm|mov)$/i)){
content.innerHTML=`<video controls src="${url}"></video>`
}
else if(path.match(/\.(mp3|wav|ogg)$/i)){
content.innerHTML=`<audio controls src="${url}"></audio>`
}
else{
content.innerHTML=`<a href="${url}" target="_blank">Download</a>`
}

modal.classList.remove("hidden")

}



function closePreview(){
document.getElementById("previewModal").classList.add("hidden")
}



document.addEventListener("keydown",(e)=>{
if(e.key==="Escape") closePreview()
})



async function deleteFile(path){
    const confirm = await Swal.fire({
        title:"Delete this file?",
        icon:"warning",
        showCancelButton:true,
        confirmButtonText:"Delete"
        })
        
        if(!confirm.isConfirmed) return
    Swal.fire({
    title:"Deleting file...",
    text:"Please wait",
    allowOutsideClick:false,
    didOpen:()=>{
    Swal.showLoading()
    }
    })
    
    try{
    
    // ambil sha file dulu
    const res=await fetch(API+"/github",{
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({
    action:"get",
    path:path
    })
    })
    
    const data=await res.json()
    
    // delete file
    await fetch(API+"/github",{
    method:"POST",
    headers:{"Content-Type":"application/json"},
    body:JSON.stringify({
    action:"delete",
    path:path,
    sha:data.sha
    })
    })
    
    // success alert
    Swal.fire({
    icon:"success",
    title:"File deleted",
    timer:1500,
    showConfirmButton:false
    })
    
    loadFiles()
    
    }catch(err){
    
    Swal.fire({
    icon:"error",
    title:"Delete failed",
    text:err.message
    })
    
    }
    
    }
    document.getElementById("pin").addEventListener("keydown",(e)=>{
        if(e.key==="Enter"){
        e.preventDefault()
        login()
        }
        })
function copyLink(path){

const url=`https://raw.githubusercontent.com/wagedev/github-storage/main/${path}`

navigator.clipboard.writeText(url)

Swal.fire("Link copied")

}